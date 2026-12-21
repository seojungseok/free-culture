import { SITE } from './site';

// Public seller identifier for this domain. Empty configuration explicitly disables verification.
const sitePublisher = SITE.url.replace(/\/$/, '') === 'https://mwohaji.kr' ? 'pub-8120273282543163' : '';
const raw = (process.env.ADSENSE_PUB_ID ?? process.env.NEXT_PUBLIC_ADSENSE_PUB_ID ?? sitePublisher).trim().replace(/^ca-/, '');
export const publisher = /^pub-[0-9]{16}$/.test(raw) && raw !== 'pub-0000000000000000' ? raw : '';
