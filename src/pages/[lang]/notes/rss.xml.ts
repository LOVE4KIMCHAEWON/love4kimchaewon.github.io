/** The notes as a feed, newest first. Feed readers need full addresses, so the site's address must be known. */
import type { APIRoute } from 'astro';
import { getContent } from '../../../lib/content.ts';
import { LANGS, t } from '../../../lib/lang.ts';
import { inlineText } from '../../../lib/markdown.ts';
import { href, paths } from '../../../lib/routes.ts';
import { l, langOf } from '../../../lib/ui.ts';
import { noteCards } from '../../../lib/views.ts';

export const getStaticPaths = () => LANGS.map((lang) => ({ params: { lang } }));
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]!);

export const GET: APIRoute = ({ params, site, url }) => {
  const lang = langOf(params), content = getContent(), full = (path: string) => new URL(path, site ?? url).href;
  const items = noteCards(lang).slice(0, 50).map((note) => `
    <item>
      <title>${esc(inlineText(note.title))}</title>
      <link>${esc(full(note.href))}</link>
      <guid isPermaLink="true">${esc(full(note.href))}</guid>
      <pubDate>${new Date(note.date).toUTCString()}</pubDate>
      ${note.abstract ? `<description>${esc(inlineText(note.abstract))}</description>` : ''}${note.column ? `
      <category>${esc(note.column.title)}</category>` : ''}
    </item>`).join('');
  const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(`${content.site.name} · ${l(lang, '笔记', 'Notes')}`)}</title>
    <link>${esc(full(href(lang, paths.notes)))}</link>
    <atom:link href="${esc(full(href(lang, paths.notes) + 'rss.xml'))}" rel="self" type="application/rss+xml"/>
    <description>${esc(t(content.site.intro, lang))}</description>
    <language>${lang === 'zh' ? 'zh-CN' : 'en'}</language>${items}
  </channel>
</rss>
`;
  return new Response(feed, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};