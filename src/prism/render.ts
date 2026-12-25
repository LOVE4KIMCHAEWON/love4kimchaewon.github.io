/**
 * PRISM-V text as finished HTML. The site's Markdown renderer does the work; this file adds what a hardware manual
 * needs on top: drawings and timing figures placed by a directive on a line of its own, names of modules in code
 * style that lead to their page, and fixed anchors.
 *
 *   {{drawing rob structure | caption}}       structure, overview, detailed or a sheet number of the detailed drawing
 *   {{timing early_tag | caption}}            a figure sampled from a simulation
 *   {{modules rob commit_unit}}               cards that lead to the reference pages
 *   {{observe mispredict 14 | text}}          the debugger capture (and cycle) in which the text can be watched
 *   {{slot name}}                             markup handed in by the page
 *   ## Heading {#anchor}                      the same anchor in both languages
 *   [text](pv:manual/rob#interface)           a link inside the section
 */
import type { Lang } from '../lib/lang.ts';
import { expandHtml, inlineHtml, renderMarkdown, type TocEntry } from '../lib/markdown.ts';
import { asset, copy, diagram, drawing, entry, findModule, link, moduleTitle, sheetName, type Module } from './index.ts';
import sheets from './sheets.json' with { type: 'json' };

export interface Rendered { html: string; toc: TocEntry[] }
export interface Context { lang: Lang; self?: string; slots?: Record<string, string> }
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const need = (name: string): Module => { const m = findModule(name); if (!m) throw new Error(`no module "${name}"`); return m; };

/** A drawing on white paper: click to enlarge, links below to the two views of the module and to the explorer. */
export function drawingFigure({ lang, self }: Context, name: string, view: string, caption = ''): string {
  const L = copy(lang), m = need(name), path = drawing(m, view);
  if (!path) throw new Error(`"${name}" has no drawing "${view}"`);
  const label = `${moduleTitle(name, lang)}: ${sheetName(m, path, lang)}`, twin = path === m.circuit ? m.overview || m.details[0]! : m.circuit;
  return figure(lang, path, label, caption, [
    [diagram(lang, path), L('在图纸浏览器中打开', 'Open in the explorer')],
    [diagram(lang, twin), path === m.circuit ? L('查看数据通路', 'View datapath') : L('查看电路', 'View circuit')],
    ...(name === self ? [] : [[link(lang)('manual/' + name), L('模块手册', 'Module reference')] as [string, string]]),
  ]);
}
export function timingFigure(lang: Lang, name: string, caption = ''): string {
  return figure(lang, `figures/${name}.svg`, caption || name.replaceAll('_', ' '), caption, []);
}
function figure(lang: Lang, path: string, alt: string, caption: string, links: [string, string][]): string {
  const size = sheets[path as keyof typeof sheets] as (string | number)[] | undefined;
  if (!size) throw new Error(`no figure "${path}"`);
  const [w, h] = lang === 'zh' ? size.slice(2, 4) : size.slice(4, 6), src = asset(path, lang);
  return `<figure class="figure drawing" style="--natural:${w}px"><a class="zoom" href="${src}" data-width="${w}" data-height="${h}"><img src="${src}" width="${w}" height="${h}" alt="${esc(alt)}" loading="lazy" decoding="async"></a>`
    + (caption ? `<figcaption>${inlineHtml(caption)}</figcaption>` : '')
    + (links.length ? `<p class="figure-links">${links.map(([href, text]) => `<a href="${esc(href)}">${esc(text)}</a>`).join('')}</p>` : '') + '</figure>';
}

export function moduleCards(lang: Lang, names: string[]): string {
  return `<ul class="module-cards">${names.map((name) => {
    const m = need(name);
    return `<li><a href="${link(lang)('manual/' + name)}"><span class="lv ${m.level}">${m.level}</span><strong>${esc(moduleTitle(name, lang))}</strong><code>${name}</code></a></li>`;
  }).join('')}</ul>`;
}

const LAB: Record<string, [string, string]> = {
  mispredict: ['分支误预测', 'Branch misprediction'], store_forward: ['Store 到 Load 的转发', 'Store-to-load forwarding'], dual_path: ['双路径执行', 'Dual-path execution'],
};
export function observeCard(lang: Lang, lab: string, text: string): string {
  const L = copy(lang), name = LAB[lab];
  if (!name) throw new Error(`no capture "${lab}"`);
  return `<a class="observe" href="${asset(`lab/${lab}.html`, 'zh')}" target="_blank" rel="noopener"><span class="observe-label">${L('在调试器中观察', 'Watch it in the debugger')} · ${L(...name)} ↗</span><span>${inlineHtml(text)}</span></a>`;
}

function directive(source: string, ctx: Context): string {
  const [head = '', ...rest] = source.split(' | '), [kind, ...args] = head.trim().split(/\s+/), caption = rest.join(' | ').trim();
  switch (kind) {
    case 'drawing': return drawingFigure(ctx, args[0]!, args[1] ?? 'structure', caption);
    case 'timing': return timingFigure(ctx.lang, args[0]!, caption);
    case 'modules': return moduleCards(ctx.lang, args);
    case 'observe': return observeCard(ctx.lang, args[0]!, caption);
    case 'slot': { const html = ctx.slots?.[args[0]!]; if (html === undefined) throw new Error(`the page has no slot "${args[0]}"`); return html; }
    default: throw new Error(`unknown directive "${kind}"`);
  }
}

/** Code that is exactly the name of a module becomes a link to it, but not inside a link, a heading or a listing. */
function linkModules(html: string, { lang, self }: Context): string {
  let closed = 0;
  return html.replace(/<(\/?)(a|h[1-6]|pre)\b[^>]*>|<code>(\w+)<\/code>/g, (all, end: string | undefined, tag: string | undefined, name: string | undefined) => {
    if (tag) { closed += end ? -1 : 1; return all; }
    return closed || name === self || !findModule(name!) ? all : `<a class="module-link" href="${link(lang)('manual/' + name)}">${all}</a>`;
  });
}

export async function render(source: string, ctx: Context): Promise<Rendered> {
  const { lang } = ctx, blocks: string[] = [], anchors: (string | undefined)[] = [];
  let listing = false;
  const text = source.split('\n').map((line) => {
    if (/^\s*```/.test(line)) listing = !listing;
    if (listing) return line;
    const block = /^\{\{(.+)\}\}\s*$/.exec(line);
    if (block) { blocks.push(block[1]!); return `\n%%pv${blocks.length - 1}%%\n`; }
    const heading = /^(#{2,4} .*?)(?:\s*\{#([\w-]+)\})?\s*$/.exec(line);
    if (heading) { anchors.push(heading[2]); return heading[1]!; }
    return line.replaceAll('](pv:', '](project:prism-v/').replaceAll('](project:prism-v/)', '](project:prism-v)').replaceAll('](project:prism-v/#', '](project:prism-v#');
  }).join('\n');
  const out = await renderMarkdown(text, { lang });
  if (out.warnings.length) throw new Error(out.warnings.map((w) => `${w.code}: ${w.detail}`).join('; '));
  const ids = new Map<string, string>();
  let at = 0;
  let html = out.html.replace(/<h[2-4] id="([^"]+)"/g, (all, id: string) => { const fixed = anchors[at++]; if (fixed) ids.set(id, fixed); return all; });
  for (const [id, fixed] of ids) html = html.replaceAll(`id="${id}"`, `id="${fixed}"`).replaceAll(`href="#${id}"`, `href="#${fixed}"`);
  html = linkModules(expandHtml(html, {
    asset: (token) => { throw new Error(`pictures are placed with a directive: ${token.file}`); },
    link: (target) => {
      const m = /^project:prism-v(?:\/([^#]*))?(#.*)?$/.exec(target);
      if (!m) throw new Error(`link outside the section: ${target}`);
      if (!entry(m[1] ?? '')) throw new Error(`link to a page that does not exist: ${target}`);
      return { href: link(lang)(m[1] ?? '') + (m[2] ?? '') };
    },
  }), ctx);
  html = html.replace(/<p>%%pv(\d+)%%<\/p>/g, (_all, i: string) => directive(blocks[Number(i)]!, ctx));
  if (html.includes('%%pv')) throw new Error('a directive must stand on a line of its own');
  return { html, toc: out.toc.map((item) => ({ ...item, id: ids.get(item.id) ?? item.id })) };
}
