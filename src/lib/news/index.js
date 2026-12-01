import { generatedNews, generatedNewsSlugs } from './generated';

function normalizePost({ slug, entry }, lang = 'fr') {
  const localized = entry[lang] || entry.fr || {};
  return {
    id: slug,
    slug,
    status: entry.status || 'published',
    publishedAt: entry.publishedAt || '',
    source: entry.source || 'LinkedIn',
    linkedinUrl: entry.linkedinUrl || null,
    image: (entry.imageByLang && entry.imageByLang[lang]) || entry.imageUpload || entry.image || '/images/hero-pool.jpg',
    imageAlt: localized.imageAlt || localized.title || '',
    imageCaption: localized.imageCaption || '',
    imageCredit: entry.imageCredit || null,
    imageLayout: entry.imageLayout || 'cover',
    imageWidth: entry.imageWidth || undefined,
    imageHeight: entry.imageHeight || undefined,
    galleryLayout: entry.galleryLayout === "contain" ? "contain" : "cover",
    galleryCreditVisible: entry.galleryCreditVisible !== false,
    galleryImages: Array.isArray(entry.galleryImages)
      ? entry.galleryImages.filter((photo) => photo && typeof photo.src === 'string' && photo.src.startsWith('/news/')).map((photo) => ({
          src: photo.src,
          alt: typeof photo.alt === 'string' ? photo.alt : photo.alt?.[lang] || photo.alt?.fr || ''
        }))
      : [],
    sources: Array.isArray(entry.sources)
      ? entry.sources
          .filter((item) => item && typeof item.url === 'string' && /^https:\/\//i.test(item.url))
          .map((item) => ({
            url: item.url,
            label: typeof item.label === 'string' ? item.label : item.label?.[lang] || item.label?.fr || item.url,
          }))
      : [],
    partnerName: entry.partnerName || null,
    partnerUrl: entry.partnerUrl || null,
    partnerLogo: entry.partnerLogo || null,
    title: localized.title || '',
    excerpt: localized.excerpt || '',
    content: Array.isArray(localized.content) ? localized.content : [],
  };
}

export async function getAllNews(lang = 'fr') {
  return generatedNews
    .map((item) => normalizePost(item, lang))
    .filter((post) => post.status === 'published')
    .sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt)));
}

export async function getNewsBySlug(slug, lang = 'fr') {
  const item = generatedNews.find((candidate) => candidate.slug === slug);
  if (!item) return null;
  const post = normalizePost(item, lang);
  const isDraftPreview = post.status === 'draft'
    && typeof item.entry.previewBranch === 'string'
    && item.entry.previewBranch.length > 0
    && process.env.VERCEL_ENV === 'preview'
    && process.env.VERCEL_GIT_COMMIT_REF === item.entry.previewBranch;
  return post.status === 'published' || isDraftPreview ? post : null;
}

export async function getAllNewsSlugs() {
  return generatedNews
    .filter((item) => (item.entry.status || 'published') === 'published')
    .map((item) => item.slug);
}

export { generatedNewsSlugs };
