/** Every page in both languages, each pointing at its translation. */
import type { APIRoute } from 'astro';
import { LANGS, htmlLang } from '../lib/lang.ts';
import { href } from '../lib/routes.ts';
import { allPaths } from '../lib/views.ts';

export const GET: APIRoute = ({ site, url }) => {
  const full = (path: string) => new URL(path, site ?? url).href.replace(/&/g, '&amp;');
  const entries = allPaths().flatMap((path) => LANGS.map((lang) => `  <url><loc>${full(href(lang, path))}</loc>${LANGS.map((other) => `<xhtml:link rel="alternate" hreflang="${htmlLang(other)}" href="${full(href(other, path))}"/>`).join('')}</url>`));
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${entries.join('\n')}\n</urlset>\n`, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};