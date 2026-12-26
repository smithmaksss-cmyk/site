// Все внутренние ссылки идут через url(): адрес сайта берётся из site.config.mjs
const base = import.meta.env.BASE_URL.replace(/\/$/, '');
export const url = (path = '/') => (/^(https?:|mailto:|tel:|#)/.test(path) ? path : `${base}${path.startsWith('/') ? path : `/${path}`}`);
export const json = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
export const telHref = (p) => `tel:${String(p).replace(/[^\d+]/g, '')}`;
