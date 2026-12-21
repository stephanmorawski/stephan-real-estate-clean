import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isLang } from '@/lib/i18n';
import { buildPageMetadata } from '@/lib/seo';
import { getAllNews } from '@/lib/news';

export async function generateMetadata({ params }) {
  const { lang } = await params;

  return buildPageMetadata({
    title: lang === 'fr'
      ? 'Actualités | Côte d’Azur Agency'
      : 'News | Côte d’Azur Agency',
    description: lang === 'fr'
      ? 'Retrouvez les actualités, prises de parole et publications de Côte d’Azur Agency.'
      : 'Explore the latest updates, publications and insights from Côte d’Azur Agency.',
    lang,
    pathname: `/${lang}/actualites`
  });
}

export default async function NewsPage({ params }) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();

  const items = await getAllNews(lang);

  return (
    <main className="container py-16">
      <h1 className="font-luxe text-4xl">
        {lang === 'fr' ? 'Actualités' : 'News'}
      </h1>

      <p className="mt-3 max-w-3xl text-zinc-700">
        {lang === 'fr'
          ? 'Une sélection de publications, prises de parole et analyses autour de l’immobilier sur la Côte d’Azur.'
          : 'A curated selection of publications, insights and market perspectives on real estate on the French Riviera.'}
      </p>

      <div className="mt-10 grid gap-6">
        {items.map((item) => {
          const isBiotPanorama = item.slug === '2026-11-25-biot-domaine-des-clausonnes'
            && item.image === '/news/villa-biot-01-villa-piscine.jpg';
          const isValbonnePortrait = item.slug === '2026-11-23-valbonne-noel-maison-famille';
          const coverCard = item.slug === '2026-11-11-antibes-garoupe-plage-publique'
            || item.slug === '2026-12-13-saint-jean-cap-ferrat-port-illumine';
          const keepImageNatural = (item.imageLayout === 'contain' && !coverCard)
            || item.image === '/news/partenariat-financement-2026-10-17-fr.png'
            || item.image === '/news/partenariat-financement-2026-10-17-en.png'
            || item.image === '/news/2026-10-27-maggie-google.png';

          return (
          <article key={item.id} className="card-luxe overflow-hidden">
            <div className={isBiotPanorama
              ? 'grid gap-0 min-[1200px]:grid-cols-[minmax(0,55fr)_minmax(0,45fr)]'
              : 'grid gap-0 md:grid-cols-[320px_1fr]'}>
              <div className={isBiotPanorama
                ? 'self-start bg-white min-[1200px]:relative min-[1200px]:w-full min-[1200px]:self-stretch min-[1200px]:overflow-hidden min-[1200px]:before:block min-[1200px]:before:aspect-[1887/1060]'
                : isValbonnePortrait ? 'aspect-[3/4] self-start overflow-hidden bg-zinc-100' : keepImageNatural ? 'self-start bg-white' : 'bg-zinc-100'}>
                {item.image ? (
                  <img
                    src={item.image}
                    alt={item.title}
                    className={isBiotPanorama
                      ? 'block h-auto w-full bg-white object-cover min-[1200px]:absolute min-[1200px]:inset-0 min-[1200px]:h-full'
                      : isValbonnePortrait ? 'block h-full w-full object-cover' : keepImageNatural ? 'block h-auto w-full bg-white' : 'h-full w-full object-cover'}
                    style={item.slug === '2026-10-29-biot-village-art-nature' ? { objectPosition: '85% center' } : undefined}
                  />
                ) : null}
              </div>

              <div className={isBiotPanorama ? 'p-8 min-[1200px]:self-center min-[1200px]:p-6 xl:p-8' : 'p-8'}>
                <div className="text-xs font-semibold uppercase tracking-[0.24em] text-[#C6A46C]">
                  {item.source}
                </div>

                <h2 className="mt-3 font-luxe text-3xl text-zinc-900">
                  {item.title}
                </h2>

                <p className="mt-4 text-zinc-700">
                  {item.excerpt}
                </p>

                <div className="mt-6 text-sm text-zinc-500">
                  {item.publishedAt}
                </div>

                <div className="mt-8 flex flex-wrap gap-3">
                  <Link
                    href={`/${lang}/actualites/${item.slug}`}
                    className="inline-flex rounded-full border border-zinc-900 px-6 py-3 text-sm font-medium text-zinc-900"
                  >
                    {lang === 'fr' ? 'Lire l’actualité' : 'Read article'}
                  </Link>

                  {item.linkedinUrl ? (
                    <Link
                      href={item.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex rounded-full border border-zinc-300 px-6 py-3 text-sm font-medium text-zinc-700"
                    >
                      LinkedIn
                    </Link>
                  ) : null}
                </div>
              </div>
            </div>
          </article>
          );
        })}
      </div>
    </main>
  );
}
