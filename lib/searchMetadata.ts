import type { Metadata } from 'next';
import { SITE } from './site';

export const experienceFeedUrl = new URL('/rss.xml', SITE.url).href;

/** Keep a page's existing search copy, canonical and real photos in every preview. */
export function withSearchMetadata(metadata: Metadata): Metadata {
  const canonical = metadata.alternates?.canonical;
  if (!canonical) return metadata;
  const canonicalUrl = typeof canonical === 'object' && !(canonical instanceof URL)
    ? canonical.url : canonical;
  const url = new URL(String(canonicalUrl), SITE.url).href;
  const openGraph = metadata.openGraph || {};
  const twitter = metadata.twitter || {};
  const images = openGraph.images && (!Array.isArray(openGraph.images) || openGraph.images.length)
    ? openGraph.images
    : [{ url: new URL('/opengraph-image', SITE.url).href, width: 1200, height: 630, alt: SITE.name }];
  const title = typeof metadata.title === 'string' ? { title: metadata.title }
    : metadata.title && 'absolute' in metadata.title && metadata.title.absolute ? {title:metadata.title.absolute} : {};
  const raw = metadata.description?.replace(/\s+/g,' ').trim();
  // Keep a complete sentence when possible. Do not leave a partial number or word in a snippet.
  let snippet = raw;
  if (raw && raw.length > 80 && /^\/(city-tour|places\/spot)\//.test(new URL(url).pathname)) {
    const first = raw.slice(0,79);
    const stop = first.lastIndexOf('. ');
    const boundary = first.lastIndexOf(' ');
    snippet = stop >= 35 ? first.slice(0,stop+1) : first.slice(0,boundary>=35 ? boundary : 79).trimEnd()+'…';
  }
  const description = snippet ? { description: snippet } : {};
  return {
    ...metadata, ...description,
    alternates: {
      ...metadata.alternates,
      types: { ...metadata.alternates?.types, 'application/rss+xml': experienceFeedUrl },
    },
    openGraph: {
      type: 'website', siteName: SITE.name, locale: 'ko_KR',
      ...title, ...openGraph, ...description, url: openGraph.url || url, images,
    },
    twitter: {
      card: 'summary_large_image', ...title, ...twitter, ...description,
      images: twitter.images || images,
    },
  };
}
