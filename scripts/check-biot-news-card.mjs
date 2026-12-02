import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium } from 'playwright';

const base = (process.env.SITE_URL || 'https://www.cotedazuragency.com').replace(/\/$/, '');
const slug = '2026-11-25-biot-domaine-des-clausonnes';
const asset = '/news/villa-biot-01-villa-piscine.jpg';
const expected = process.env.EXPECTED_SHA;
const output = 'artifacts/post-production/biot-news-card';
const sizes = [[390, 844], [768, 1024], [1024, 768], [1199, 900], [1200, 900], [1280, 900], [1440, 900], [1920, 1080]];
await fs.mkdir(output, { recursive: true });
const report = [];
const failures = [];
const readVersion = async () => {
  const response = await fetch(base + '/api/version', { cache: 'no-store', signal: AbortSignal.timeout(20000) });
  assert.equal(response.status, 200);
  return (await response.json()).commitSha;
};
if (expected) assert.equal(await readVersion(), expected);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE || undefined });
try {
  for (const lang of ['fr', 'en']) for (const [width, height] of sizes) {
    const label = `${lang}-${width}`;
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    try {
      await page.route('**/*', route =>
        !['GET', 'HEAD'].includes(route.request().method()) ? route.abort() : route.continue());
      const response = await page.goto(`${base}/${lang}/actualites`, { waitUntil: 'domcontentloaded' });
      assert.equal(response.status(), 200);
      const card = page.locator('main article').filter({ has: page.locator(`a[href="/${lang}/actualites/${slug}"]`) });
      const photo = card.locator(`img[src="${asset}"]`);
      await photo.waitFor({ state: 'visible' });
      const metrics = await photo.evaluate(async img => {
        await img.decode();
        await document.fonts.ready;
        const bounds = img.getBoundingClientRect();
        const grid = img.parentElement.parentElement;
        const [media, copy] = grid.children;
        const row = grid.getBoundingClientRect();
        const text = copy.getBoundingClientRect();
        const fit = getComputedStyle(img).objectFit;
        const scale = Math.max(bounds.width / img.naturalWidth, bounds.height / img.naturalHeight);
        return {
          fit, width: bounds.width, height: bounds.height,
          naturalRatio: img.naturalWidth / img.naturalHeight,
          bottomGap: row.bottom - bounds.bottom,
          copyOverlap: bounds.right - text.left,
          stacked: text.top >= media.getBoundingClientRect().bottom - 2,
          overflow: document.documentElement.scrollWidth - innerWidth,
          lostWidth: 1 - bounds.width / (scale * img.naturalWidth),
          lostHeight: 1 - bounds.height / (scale * img.naturalHeight)
        };
      });
      await card.screenshot({ path: `${output}/${label}.png`, animations: 'disabled' });
      report.push({ label, ...metrics });
      assert(metrics.overflow <= 2, 'horizontal overflow');
      assert.equal(metrics.fit, 'cover');
      if (width >= 1200) {
        assert(!metrics.stacked, 'desktop should show the image beside the article text');
        assert(Math.abs(metrics.copyOverlap) < 2, 'photo must end at the text column, without overlapping it');
        assert(Math.abs(metrics.bottomGap) < 2, `blank band below the photo: ${metrics.bottomGap}px`);
        assert(Math.max(metrics.lostWidth, metrics.lostHeight) < 0.13, 'the panorama is excessively cropped');
      } else {
        assert(metrics.stacked, 'the entire image should be shown above the text');
        assert(Math.max(metrics.lostWidth, metrics.lostHeight) < 0.01, 'the stacked panorama is cropped');
      }
    } catch (error) {
      failures.push(`${label}: ${error.message}`);
    } finally {
      await page.close();
    }
  }
  if (expected) assert.equal(await readVersion(), expected);
} finally {
  await browser.close();
  await fs.writeFile(output + '/report.json', JSON.stringify({ base, expected, report, failures }, null, 2));
}
console.log(JSON.stringify({ checked: report.length, failures }));
assert.deepEqual(failures, []);
