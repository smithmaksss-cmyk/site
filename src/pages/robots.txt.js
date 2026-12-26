import { IS_TEST } from '../../site.config.mjs';
export const GET = ({ site }) => new Response(IS_TEST ? 'User-agent: *\nDisallow: /\n'
  : `User-agent: *\nDisallow: ${import.meta.env.BASE_URL.replace(/\/$/, '')}/admin/\nDisallow: ${import.meta.env.BASE_URL.replace(/\/$/, '')}/zakaz/\n\nSitemap: ${new URL(`${import.meta.env.BASE_URL.replace(/\/$/, '')}/sitemap-index.xml`, site).href}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
