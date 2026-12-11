import type { APIRoute } from 'astro';
import { siteUrl } from '../data/site.ts';

export const GET: APIRoute = () => new Response(
  `User-agent: *\nDisallow:\nSitemap: ${new URL('sitemap.xml', siteUrl).href}\n`,
  { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
);
