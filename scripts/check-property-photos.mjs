import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = new URL(process.env.SITE_URL || 'http://127.0.0.1:4275');
const browser = await chromium.launch(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {});
try {
  for (const [lang, width, height, touch] of [['fr', 1440, 900, false], ['fr', 390, 844, true], ['en', 1440, 900, false], ['en', 390, 844, true]]) {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
    try {
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', err => errors.push(err.message));
      const catalogue = new URL(`/${lang}/vente`, base);
      assert.equal((await page.goto(catalogue.href)).status(), 200);
      const enlarge = lang === 'fr' ? /^Agrandir la photo/ : /^Enlarge photo/;
      const close = lang === 'fr' ? 'Fermer' : 'Close';
      const next = lang === 'fr' ? 'Photo suivante' : 'Next photo';
      const previous = lang === 'fr' ? 'Photo précédente' : 'Previous photo';
      const launch = async button => {
        if (touch) await button.tap();
        else await button.click();
        await page.locator('dialog[open]').waitFor();
        const dialog = page.getByRole('dialog');
        await dialog.getByRole('button', { name: close }).waitFor();
        assert.equal(await dialog.getByRole('button', { name: close }).evaluate(el => el === document.activeElement), true, 'Close receives focus');
        await dialog.locator('img').evaluate(async img => {
          await img.decode();
          if (!img.naturalWidth) throw new Error('Large image is empty');
          if (getComputedStyle(img).objectFit !== 'contain') throw new Error('Large image is cropped');
          const rect = img.getBoundingClientRect();
          if (rect.left < -1 || rect.top < -1 || rect.right > innerWidth + 1 || rect.bottom > innerHeight + 1) {
            throw new Error('Large image extends off-screen');
          }
        });
        return dialog;
      };
      const card = page.locator('main article').filter({ has: page.getByRole('button', { name: enlarge }) }).first();
      const cover = card.getByRole('button', { name: enlarge });
      const link = card.getByRole('link');
      const detailHref = await link.getAttribute('href');
      assert.ok(detailHref);
      const coverSrc = await link.locator('img').getAttribute('src');
      let dialog = await launch(cover);
      assert.equal(page.url(), catalogue.href, 'Enlarging a catalogue cover does not navigate away');
      assert.equal(await dialog.locator('img').getAttribute('src'), coverSrc);
      const position = dialog.locator('[aria-live="polite"]');
      const count = Number((await position.innerText()).split('/')[1]);
      assert.ok(count >= 1);
      const catalogueSources = [coverSrc];
      const nextButton = dialog.getByRole('button', { name: next });
      if (count > 1) {
        for (let i = 1; i < count; i++) {
          await nextButton.click();
          assert.equal((await position.innerText()).trim(), `${i + 1} / ${count}`);
          catalogueSources.push(await dialog.locator('img').getAttribute('src'));
        }
        await nextButton.click();
        assert.equal(await dialog.locator('img').getAttribute('src'), coverSrc, 'Last photo wraps to the first');
      } else {
        assert.equal(await nextButton.count(), 0, 'Single photo has no navigation');
      }
      await dialog.getByRole('button', { name: close }).click();
      await page.locator('dialog[open]').waitFor({ state: 'hidden' });
      await cover.evaluate(el => { if (el !== document.activeElement) throw new Error('Focus not restored to cover'); });
      await link.getByRole('heading', { level: 2 }).click();
      await page.waitForURL(new URL(detailHref, base).href);
      const photos = page.getByRole('button', { name: enlarge });
      await photos.first().waitFor();
      const n = await photos.count();
      assert.equal(n, count, 'Catalogue offers the full detail gallery');
      assert.deepEqual(await photos.locator('img').evaluateAll(imgs => imgs.map(img => img.getAttribute('src'))), catalogueSources, 'Catalogue and detail use the same photos in the same order');
      const index = n > 1 ? 1 : 0;
      const thumb = photos.nth(index);
      const expectedPhoto = await thumb.locator('img').getAttribute('src');
      dialog = await launch(thumb);
      assert.equal(await dialog.locator('img').getAttribute('src'), expectedPhoto, 'Clicked image matches enlarged image');
      assert.equal((await dialog.locator('[aria-live="polite"]').innerText()).trim(), `${index + 1} / ${n}`);
      if (n > 1) {
        const to = (index + 1) % n;
        await dialog.getByRole('button', { name: next }).click();
        assert.equal(await dialog.locator('img').getAttribute('src'), await photos.nth(to).locator('img').getAttribute('src'));
        if (touch) await dialog.getByRole('button', { name: previous }).tap();
        else await page.keyboard.press('ArrowLeft');
        assert.equal(await dialog.locator('img').getAttribute('src'), expectedPhoto);
      }
      if (touch) await dialog.getByRole('button', { name: close }).tap();
      else await page.keyboard.press('Escape');
      await page.locator('dialog[open]').waitFor({ state: 'hidden' });
      await thumb.evaluate(el => { if (el !== document.activeElement) throw new Error('Focus not restored to detail photo'); });
      assert.deepEqual(errors, [], 'No uncaught JavaScript errors');
      console.log(`${lang} ${width}×${height}: catalogue + fiche (${n} photo(s)), agrandissement, fermeture et focus OK`);
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
