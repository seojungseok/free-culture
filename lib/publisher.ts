const raw = (process.env.ADSENSE_PUB_ID || process.env.NEXT_PUBLIC_ADSENSE_PUB_ID || '').trim().replace(/^ca-/, '');
export const publisher = /^pub-[0-9]{16}$/.test(raw) && raw !== 'pub-0000000000000000' ? raw : '';
