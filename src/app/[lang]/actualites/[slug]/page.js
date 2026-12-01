import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isLang } from '@/lib/i18n';
import { buildPageMetadata, truncateText } from '@/lib/seo';
import { getAllNewsSlugs, getNewsBySlug } from '@/lib/news';
import { headers } from 'next/headers';

export async function generateStaticParams() {
  const slugs = await getAllNewsSlugs();
  return slugs.flatMap((slug) => [{ lang: 'fr', slug }, { lang: 'en', slug }]);
}

async function NewsJsonLd({ article, lang }) {
  const nonce = (await headers()).get('x-nonce') || undefined;
  const baseUrl = 'https://www.cotedazuragency.com';
  const url = `${baseUrl}/${lang}/actualites/${article.slug}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.excerpt,
    datePublished: article.publishedAt,
    mainEntityOfPage: url,
    image: article.image ? [/^https?:\/\//i.test(article.image) ? article.image : `${baseUrl}${article.image.startsWith('/') ? '' : '/'}${article.image}`] : undefined,
    author: {
      '@id': `${baseUrl}/#stephan-morawski`
    },
    publisher: {
      '@id': `${baseUrl}/#organization`
    }
  };

  return (
    <script
      nonce={nonce}
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}

export async function generateMetadata({ params }) {
  const { lang, slug } = await params;

  const article = await getNewsBySlug(slug, lang);
  if (!article) {
    return buildPageMetadata({
      title: 'Actualités | Côte d’Azur Agency',
      description: 'Actualités de Côte d’Azur Agency.',
      lang,
      pathname: `/${lang}/actualites/${slug}`
    });
  }

  const metadata = buildPageMetadata({
    title: `${article.title} | Côte d’Azur Agency`,
    description: truncateText(article.excerpt || article.title, 160),
    lang,
    pathname: `/${lang}/actualites/${slug}`,
    image: article.image || '/images/hero-pool.jpg',
    imageWidth: article.imageWidth || 1200,
    imageHeight: article.imageHeight || 630
  });
  return article.status === 'draft'
    ? { ...metadata, robots: { index: false, follow: false } }
    : metadata;
}

export default async function NewsDetailPage({ params }) {
  const { lang, slug } = await params;
  if (!isLang(lang)) notFound();

  const article = await getNewsBySlug(slug, lang);
  if (!article) notFound();

  return (
    <main className="container py-16">
      {article.status === 'published' ? <NewsJsonLd article={article} lang={lang} /> : null}

      <article className="mx-auto max-w-4xl">
        <div className="text-xs font-semibold uppercase tracking-[0.24em] text-[#C6A46C]">
          {article.source}
        </div>

        <h1 className="mt-4 font-luxe text-4xl leading-tight text-zinc-900 md:text-6xl">
          {article.title}
        </h1>

        <div className="mt-6 text-sm text-zinc-500">
          {article.publishedAt}
        </div>

        {article.image ? (
          <div className="mt-10 overflow-hidden rounded-[28px] bg-zinc-100">
            <img src={article.image} alt={article.imageAlt || article.title} className={(article.imageLayout === 'contain' || article.image === '/news/partenariat-financement-2026-10-17-fr.png' || article.image === '/news/partenariat-financement-2026-10-17-en.png' || article.image === '/news/2026-10-27-maggie-google.png') ? 'h-auto w-full bg-white object-contain' : 'h-full w-full object-cover'} />
          </div>
        ) : null}

        {article.image && (article.imageCaption || article.imageCredit) ? (
          <div className="mt-3 text-sm leading-relaxed text-zinc-500">
            {article.imageCaption ? <p>{article.imageCaption}</p> : null}
            {article.imageCredit ? (
              <p>
                {lang === 'fr' ? 'Photo : ' : 'Photo: '}
                <a href={article.imageCredit.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
                  {article.imageCredit.author}{/(?:commons|upload)\.wikimedia\.org/i.test(article.imageCredit.sourceUrl || '') && !/Wikimedia Commons/i.test(article.imageCredit.author || '') ? ' / Wikimedia Commons' : ''}
                </a>
                {' — '}
                <a href={article.imageCredit.licenseUrl} target="_blank" rel="license noopener noreferrer" className="underline underline-offset-4">
                  {article.imageCredit.license}
                </a>
              </p>
            ) : null}
          </div>
        ) : null}

        {article.galleryImages?.length ? (
          <div className="mt-5">
            <div className="grid gap-4 sm:grid-cols-3">
              {article.galleryImages.map((photo) => (
                <figure key={photo.src} className="overflow-hidden rounded-2xl bg-zinc-100">
                  <img src={photo.src} alt={photo.alt || article.title} loading="lazy" className={article.galleryLayout === "contain" ? "aspect-[3/2] h-auto w-full object-contain" : "aspect-[3/2] h-auto w-full object-cover"} />
                </figure>
              ))}
            </div>
            {article.galleryCreditVisible ? (<p className="mt-2 text-sm text-zinc-500">© Côte d’Azur Agency</p>) : null}
          </div>
        ) : null}

        <div className="mt-10 space-y-6 text-lg leading-relaxed text-zinc-700">
          {article.content.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>

        {article.sources?.length ? (
          <aside className="mt-10 rounded-[28px] border border-zinc-200 p-6">
            <h2 className="text-lg font-semibold text-zinc-900">
              {lang === 'fr' ? 'Sources officielles' : 'Official sources'}
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-zinc-700">
              {article.sources.map((item) => (
                <li key={item.url}>
                  <a href={item.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </aside>
        ) : null}

        {article.partnerUrl ? (
          <aside className="mt-10 rounded-[28px] border border-zinc-200 bg-white p-6 shadow-sm md:p-8">
            {article.partnerLogo ? (
              <a
                href={article.partnerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block"
                aria-label={article.partnerName || 'Partner'}
              >
                <img
                  src={article.partnerLogo}
                  alt={article.partnerName || 'Partner'}
                  className="h-14 w-auto max-w-[280px] object-contain md:h-16"
                />
              </a>
            ) : null}

            <div className="mt-6 flex flex-wrap items-center gap-4">
              <a
                href={article.partnerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex rounded-full border border-zinc-900 px-6 py-3 text-sm font-medium text-zinc-900 transition hover:bg-zinc-900 hover:text-white"
              >
                {lang === 'fr'
                  ? `Découvrir ${article.partnerName || 'le partenaire'}`
                  : `Visit ${article.partnerName || 'partner'}`}
              </a>
            </div>
          </aside>
        ) : null}

        <div className="mt-10 flex flex-wrap gap-3">
          <Link
            href={`/${lang}/actualites`}
            className="inline-flex rounded-full border border-zinc-900 px-6 py-3 text-sm font-medium text-zinc-900"
          >
            {lang === 'fr' ? 'Retour aux actualités' : 'Back to news'}
          </Link>

          {article.linkedinUrl ? (
            <Link
              href={article.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex rounded-full border border-zinc-300 px-6 py-3 text-sm font-medium text-zinc-700"
            >
              LinkedIn
            </Link>
          ) : null}
        </div>
      </article>
    </main>
  );
}
