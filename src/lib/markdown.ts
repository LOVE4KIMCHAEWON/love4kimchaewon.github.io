/**
 * The site's only Markdown renderer. It runs at build time, and in the content check.
 *
 * Source text is parsed, raw HTML is folded into the tree, and everything is sanitized against an allowlist BEFORE
 * any trusted step runs. Later steps (maths, highlighting, figures, links) only ever add markup that this file
 * produces. Figures and internal links are left as comment tokens, which sanitized input cannot contain, and are
 * filled in by `expandHtml`, because their addresses depend on the language and on where the site is published.
 */
import GithubSlugger from 'github-slugger';
import type { Element, ElementContent, Nodes, Parents, Root } from 'hast';
import { toHtml } from 'hast-util-to-html';
import { toString } from 'hast-util-to-string';
import katex from 'katex';
import type { Nodes as MdNodes, Root as MdRoot } from 'mdast';
import { toString as mdToString } from 'mdast-util-to-string';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize, { defaultSchema, type Options as Schema } from 'rehype-sanitize';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { bundledLanguages, bundledLanguagesInfo, createHighlighter, type BundledLanguage, type Highlighter } from 'shiki';
import { unified } from 'unified';
import { visit } from 'unist-util-visit';
import { darkTheme, lightTheme } from './code-theme.ts';
import type { Lang } from './lang.ts';

export interface TocEntry { id: string; text: string; depth: number }
export interface RenderWarning { code: 'math' | 'code-language' | 'image-source' | 'html-removed' | 'obsidian-syntax' | 'link-relative' | 'image-alt'; detail: string }
export interface Rendered {
  html: string;
  toc: TocEntry[];
  warnings: RenderWarning[];
  /** Image files the text uses, as written: `assets/name.png`, relative to the note or project folder. */
  assets: string[];
  /** Internal link targets, as written: `article:slug#heading`. */
  links: string[];
  figures: number;
  hasMath: boolean;
  hasMermaid: boolean;
}

/** `article:slug`, `column:slug`, `project:slug` and `project:slug/page`, each with an optional `#heading`. `note:` is the same as `article:`. */
export const INTERNAL_LINK = /^(article|note|column|project):([^\s#]+)(#.*)?$/;
/** An image that belongs to the content: `assets/name.png`, optionally written with `./` or `../` in front. */
export const ASSET_PATH = /^(?:\.\/|(?:\.\.\/)+)?(assets\/[\w.-]+)$/;
const parser = unified().use(remarkParse).use(remarkGfm).use(remarkMath);
const normalize = (source: string) => source.replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '');
export const parseMarkdown = (source: string): MdRoot => parser.parse(normalize(source));
const displayMath = (value: string) => ({ type: 'math', value, data: { hName: 'pre', hChildren: [{ type: 'element', tagName: 'code', properties: { className: ['language-math', 'math-display'] }, children: [{ type: 'text', value }] }] } });

const schema: Schema = {
  ...defaultSchema,
  tagNames: [...(defaultSchema.tagNames ?? []).filter((t) => !['picture', 'source', 'tt', 'strike'].includes(t)), 'mark', 'u', 'small', 'abbr', 'figure', 'figcaption', 'cite', 'time'],
  attributes: {
    a: ['href', 'title', ['id', /^user-content-/], ['ariaDescribedBy', 'footnote-label'], 'ariaLabel', 'dataFootnoteRef', 'dataFootnoteBackref', ['className', 'data-footnote-backref']],
    img: ['src', 'alt', 'title'],
    code: [['className', /^language-[\w+#.-]+$/, 'math-inline', 'math-display'], 'dataTitle'],
    input: [['type', 'checkbox'], ['disabled', true], 'checked'],
    li: [['className', 'task-list-item'], ['id', /^user-content-/]],
    ul: [['className', 'contains-task-list']], ol: [['className', 'contains-task-list'], 'start', 'reversed'],
    h2: [['className', 'sr-only'], ['id', 'footnote-label']],
    section: ['dataFootnotes', ['className', 'footnotes']],
    td: ['align', 'colSpan', 'rowSpan'], th: ['align', 'colSpan', 'rowSpan', 'scope'],
    details: ['open'], abbr: ['title'], time: ['dateTime'], sup: [], q: ['cite'], blockquote: ['cite'],
    '*': ['lang', 'dir'],
  },
  clobber: [], // ids are restricted to known prefixes above, headings get theirs after sanitizing
  protocols: { href: ['http', 'https', 'mailto', 'article', 'note', 'column', 'project'], src: ['http', 'https'], cite: ['http', 'https'] },
  strip: ['script', 'style', 'template', 'noscript', 'iframe', 'object', 'embed', 'form', 'textarea', 'select', 'button', 'svg', 'math', 'video', 'audio', 'canvas'],
};

const toHast = (lang: Lang) => unified()
  .use(remarkRehype, { allowDangerousHtml: true, clobberPrefix: 'user-content-', footnoteLabel: lang === 'zh' ? '脚注' : 'Footnotes', footnoteBackLabel: lang === 'zh' ? '回到正文' : 'Back to content' })
  .use(rehypeRaw).use(rehypeSanitize, schema);
const processors = { zh: toHast('zh'), en: toHast('en') };

// Syntax highlighting --------------------------------------------------------------------------------------------

const PRELOAD: BundledLanguage[] = ['c', 'cpp', 'system-verilog', 'verilog', 'asm', 'mipsasm', 'python', 'javascript', 'typescript', 'bash', 'powershell', 'json', 'yaml'];
const PLAIN = new Set(['', 'text', 'txt', 'plain', 'plaintext', 'output', 'console-output']);
const LABELS: Record<string, string> = { asm: 'Assembly', mipsasm: 'MIPS assembly', bash: 'Shell', sh: 'Shell', shell: 'Shell', json: 'JSON', yaml: 'YAML', 'system-verilog': 'SystemVerilog' };
let highlighter: Promise<Highlighter> | undefined;
async function highlighterFor(languages: string[]): Promise<Highlighter> {
  highlighter ??= createHighlighter({ themes: [lightTheme, darkTheme], langs: PRELOAD });
  const h = await highlighter;
  const loaded = new Set(h.getLoadedLanguages());
  for (const l of languages) if (!loaded.has(l) && l in bundledLanguages) await h.loadLanguage(l as BundledLanguage);
  return h;
}
const languageLabel = (l: string) => LABELS[l] ?? bundledLanguagesInfo.find((i) => i.id === l || i.aliases?.includes(l))?.name ?? l;

// Trusted transforms ---------------------------------------------------------------------------------------------

interface Env { lang: Lang; out: Rendered; slugger: GithubSlugger; shift: number; hl: Highlighter; footnotes: boolean; tables: number }
const h = (tagName: string, properties: Element['properties'], ...children: ElementContent[]): Element => ({ type: 'element', tagName, properties, children });
const text = (value: string): ElementContent => ({ type: 'text', value });
const raw = (value: string) => ({ type: 'raw', value }) as unknown as ElementContent;
const isElement = (n: Nodes, tag?: string): n is Element => n.type === 'element' && (!tag || n.tagName === tag);
const encode = (value: unknown) => Buffer.from(JSON.stringify(value), 'utf8').toString('base64url');
const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

const CALLOUT: Record<string, { kind: string; zh: string; en: string }> = {
  note: { kind: 'note', zh: '说明', en: 'Note' }, info: { kind: 'note', zh: '说明', en: 'Note' }, abstract: { kind: 'note', zh: '摘要', en: 'Summary' }, summary: { kind: 'note', zh: '摘要', en: 'Summary' }, quote: { kind: 'note', zh: '引用', en: 'Quote' },
  tip: { kind: 'tip', zh: '提示', en: 'Tip' }, hint: { kind: 'tip', zh: '提示', en: 'Tip' }, success: { kind: 'tip', zh: '完成', en: 'Success' },
  important: { kind: 'important', zh: '重点', en: 'Important' }, question: { kind: 'important', zh: '问题', en: 'Question' }, faq: { kind: 'important', zh: '问题', en: 'Question' }, todo: { kind: 'important', zh: '待办', en: 'To do' },
  warning: { kind: 'warning', zh: '注意', en: 'Warning' }, caution: { kind: 'warning', zh: '注意', en: 'Caution' }, attention: { kind: 'warning', zh: '注意', en: 'Attention' }, danger: { kind: 'warning', zh: '危险', en: 'Danger' }, error: { kind: 'warning', zh: '错误', en: 'Error' }, bug: { kind: 'warning', zh: '缺陷', en: 'Bug' }, failure: { kind: 'warning', zh: '失败', en: 'Failure' },
  example: { kind: 'example', zh: '示例', en: 'Example' }, editor: { kind: 'editor', zh: '编者注', en: 'Editor’s note' },
};
export const isKnownCallout = (k: string) => k.toLowerCase() in CALLOUT;

function mathHtml(tex: string, displayMode: boolean, env: Env): string {
  env.out.hasMath = true;
  try { return katex.renderToString(tex, { displayMode, throwOnError: true, strict: false, trust: false, output: 'htmlAndMathml', maxSize: 60, maxExpand: 1000 }); }
  catch (e) {
    env.out.warnings.push({ code: 'math', detail: `${tex.trim().slice(0, 120)} (${e instanceof Error ? e.message.replace(/^KaTeX parse error: /, '').slice(0, 160) : 'error'})` });
    return `<code class="math-error">${escapeHtml(tex)}</code>`;
  }
}

/** Captions support inline code and maths, nothing else. */
function captionHtml(value: string, env: Env): string {
  return value.split(/(`[^`]+`|\$[^$]+\$)/g).map((part) => {
    if (/^`[^`]+`$/.test(part)) return `<code>${escapeHtml(part.slice(1, -1))}</code>`;
    if (/^\$[^$]+\$$/.test(part)) return mathHtml(part.slice(1, -1), false, env);
    return escapeHtml(part);
  }).join('');
}

function image(el: Element, env: Env, inline: boolean): ElementContent {
  const src = String(el.properties.src ?? ''), alt = String(el.properties.alt ?? ''), title = String(el.properties.title ?? '');
  const file = ASSET_PATH.exec(src)?.[1];
  if (!file) {
    // Pictures are kept with the content. A remote picture becomes a link instead of loading from another site.
    env.out.warnings.push({ code: 'image-source', detail: src.slice(0, 200) || alt });
    const label = alt || (env.lang === 'zh' ? '图片' : 'image');
    return /^https?:/.test(src) ? h('a', { href: src, rel: ['noopener', 'noreferrer'], className: ['ext'] }, text(label)) : h('span', { className: ['missing'] }, text(`[${label}]`));
  }
  if (!env.out.assets.includes(file)) env.out.assets.push(file);
  if (!inline) env.out.figures++;
  if (!alt) env.out.warnings.push({ code: 'image-alt', detail: title || file });
  const [caption = '', credit = ''] = title.split(/\s\|\s/, 2);
  return raw(`<!--wb:asset:${encode({ file, alt, caption: captionHtml(caption, env), credit: captionHtml(credit, env), inline })}-->`);
}

function codeBlock(pre: Element, code: Element, env: Env): ElementContent[] {
  const classes = (code.properties.className as string[] | undefined) ?? [];
  const source = toString(code).replace(/\n$/, '');
  if (classes.includes('math-display')) return [h('div', { className: ['math-block'], tabIndex: 0 }, raw(mathHtml(source, true, env)))];
  const wanted = classes.find((c) => c.startsWith('language-'))?.slice(9).toLowerCase() ?? '';
  const title = String(code.properties.dataTitle ?? '');
  if (wanted === 'mermaid') {
    env.out.hasMermaid = true;
    return [h('figure', { className: ['diagram'], dataMermaid: '' }, h('pre', {}, text(source)), ...(title ? [h('figcaption', {}, text(title))] : []))];
  }
  const known = env.hl.getLoadedLanguages().includes(wanted);
  if (!known && !PLAIN.has(wanted)) env.out.warnings.push({ code: 'code-language', detail: wanted });
  const lit = env.hl.codeToHast(source, { lang: known ? wanted : 'text', themes: { light: lightTheme.name!, dark: darkTheme.name! }, defaultColor: false });
  const block = lit.children.find((c): c is Element => isElement(c as Nodes, 'pre'))!;
  block.properties = { className: ['code-pre'], tabIndex: 0 };
  void pre;
  const label = known ? languageLabel(wanted) : '';
  return [h('figure', { className: ['code'], dataLang: label || undefined }, h('figcaption', {}, h('span', { className: ['code-title'] }, text(title || label)), ...(title && label ? [h('span', { className: ['code-lang'] }, text(label))] : [])), block)];
}

function link(el: Element, env: Env): ElementContent[] {
  const href = String(el.properties.href ?? '');
  walk(el, env);
  if ('dataFootnoteRef' in el.properties || 'dataFootnoteBackref' in el.properties || href.startsWith('#')) return [el];
  if (INTERNAL_LINK.test(href)) {
    if (!env.out.links.includes(href)) env.out.links.push(href);
    return [raw(`<!--wb:link:${encode(href)}-->`), ...el.children, raw('<!--wb:end-->')];
  }
  if (/^https?:|^mailto:/.test(href)) { el.properties = { href, ...(el.properties.title ? { title: el.properties.title } : {}), rel: ['noopener', 'noreferrer'], className: ['ext'] }; return [el]; }
  // A path written by hand would break when the site moves to another base path; internal links use the schemes.
  if (href) env.out.warnings.push({ code: 'link-relative', detail: href.slice(0, 200) });
  return [h('span', { className: ['missing'] }, ...el.children)];
}

function callout(el: Element, env: Env): ElementContent[] | null {
  const first = el.children.find((c): c is Element => c.type === 'element');
  const lead = first?.tagName === 'p' ? first.children[0] : undefined;
  const m = lead?.type === 'text' ? /^\[!([\w-]+)\][+-]?[ \t]*([^\n]*)(?:\n|$)/.exec(lead.value) : null;
  if (!m || !first || lead?.type !== 'text') return null;
  const def = CALLOUT[m[1]!.toLowerCase()] ?? CALLOUT.note!;
  lead.value = lead.value.slice(m[0].length);
  // Anything after the marker on the first line belongs to the title, including inline code or emphasis.
  const title: ElementContent[] = [text(m[2]!.trim())];
  if (!m[0].endsWith('\n')) {
    const rest = first.children.slice(1), stop = rest.findIndex((c) => c.type === 'text' && c.value.includes('\n'));
    const taken = stop < 0 ? rest : rest.slice(0, stop);
    first.children = stop < 0 ? [] : rest.slice(stop);
    title.push(...taken);
    const next = first.children[0];
    if (next?.type === 'text') { const i = next.value.indexOf('\n'); title.push(text(next.value.slice(0, i))); next.value = next.value.slice(i + 1); }
  }
  if (!toString(first).trim() && !first.children.some((c) => c.type === 'element')) el.children = el.children.filter((c) => c !== first);
  const named = title.some((c) => c.type !== 'text' || c.value.trim());
  const heading = h('p', { className: ['callout-title'] }, ...(named ? title : [text(def[env.lang])]));
  walk(heading, env); walk(el, env);
  return [h('aside', { className: ['callout', `callout-${def.kind}`] }, heading, ...el.children.filter((c) => c.type !== 'text' || c.value.trim()))];
}

function paragraph(el: Element, env: Env): ElementContent[] {
  const solid = el.children.filter((c) => !(c.type === 'text' && !c.value.trim()) && !(isElement(c, 'br')));
  if (solid.length && solid.every((c) => isElement(c, 'img'))) {
    const figures = solid.map((c) => image(c as Element, env, false));
    return figures.length > 1 ? [h('div', { className: ['figure-row'] }, ...figures)] : figures;
  }
  walk(el, env);
  return [el];
}

function heading(el: Element, env: Env): ElementContent[] {
  const depth = Math.min(6, Number(el.tagName[1]) + env.shift);
  // Read before formulas are typeset: `$t_{pd}$` is "t_pd" in the contents list.
  let label = '';
  visit(el, (node, _index, parent) => { if (node.type === 'text') label += parent && isElement(parent, 'code') && (parent.properties.className as string[] | undefined)?.includes('math-inline') ? node.value.replace(/[\\{}]/g, '') : node.value; });
  label = label.trim();
  walk(el, env);
  if (env.footnotes) return [el];
  const id = env.slugger.slug(label || 'section');
  if (depth <= 3) env.out.toc.push({ id, text: label, depth });
  return [h(`h${depth}`, { id }, ...el.children, h('a', { className: ['anchor'], href: `#${id}`, ariaLabel: env.lang === 'zh' ? `链接到“${label}”` : `Link to “${label}”` }, text('#')))];
}

function element(el: Element, env: Env): ElementContent[] {
  switch (el.tagName) {
    case 'pre': { const code = el.children.find((c): c is Element => isElement(c, 'code')); if (code) return codeBlock(el, code, env); break; }
    case 'code': if ((el.properties.className as string[] | undefined)?.includes('math-inline')) return [raw(mathHtml(toString(el), false, env))]; return [h('code', {}, ...el.children)];
    case 'p': return paragraph(el, env);
    case 'img': return [image(el, env, true)];
    case 'a': return link(el, env);
    case 'blockquote': { const c = callout(el, env); if (c) return c; break; }
    // A wide table scrolls sideways inside its own box, which the keyboard can reach. Each box has its own name.
    case 'table': walk(el, env); env.tables++; return [h('div', { className: ['table-wrap'], tabIndex: 0, role: 'region', ariaLabel: env.lang === 'zh' ? `表格 ${env.tables}` : `Table ${env.tables}` }, el)];
    // An empty corner cell is not a heading of anything.
    case 'th': if (!toString(el).trim()) el.tagName = 'td'; break;
    case 'h1': case 'h2': case 'h3': case 'h4': case 'h5': case 'h6': return heading(el, env);
    case 'section': if ('dataFootnotes' in el.properties) { const was = env.footnotes; env.footnotes = true; walk(el, env); env.footnotes = was; return [el]; } break;
  }
  walk(el, env);
  return [el];
}

function walk(parent: Parents, env: Env): void {
  const out: Nodes[] = [];
  for (const node of parent.children as Nodes[]) {
    if (node.type === 'element') out.push(...element(node, env));
    else if (node.type === 'text') {
      if (/!?\[\[[^\]\n]+\]\]/.test(node.value)) env.out.warnings.push({ code: 'obsidian-syntax', detail: /!?\[\[[^\]\n]+\]\]/.exec(node.value)![0] });
      out.push(node);
    } else if ((node as { type: string }).type === 'raw') out.push(node);
  }
  (parent as { children: Nodes[] }).children = out;
}

export async function renderMarkdown(source: string, { lang }: { lang: Lang }): Promise<Rendered> {
  const out: Rendered = { html: '', toc: [], warnings: [], assets: [], links: [], figures: 0, hasMath: false, hasMermaid: false };
  const normalized = normalize(source), tree: MdRoot = parser.parse(normalized);
  const languages = new Set<string>();
  let shift = 0;
  visit(tree, (node, index, parent) => {
    // `$$ x $$` alone on one line is display maths to every author, but remark-math reads it as inline.
    if (node.type === 'paragraph' && parent && index !== undefined && node.children.length === 1 && node.children[0]!.type === 'inlineMath') {
      const only = node.children[0]!, at = only.position?.start.offset ?? 0;
      if (tree === parent || parent.type === 'listItem' || parent.type === 'blockquote') if (normalized.startsWith('$$', at)) parent.children[index] = displayMath(only.value) as never;
    }
    if (node.type === 'code') {
      if (node.lang) languages.add(node.lang.toLowerCase());
      const title = /(?:^|\s)title=(?:"([^"]*)"|(\S+))/.exec(node.meta ?? '');
      if (title) node.data = { ...node.data, hProperties: { ...(node.data as { hProperties?: object } | undefined)?.hProperties, dataTitle: title[1] ?? title[2] } } as never;
    }
    if (node.type === 'heading' && node.depth === 1) shift = 1; // the page title is the only h1
    if (node.type === 'html') { const bad = /<(script|style|iframe|object|embed|form|video|audio|svg|math|button|template)\b/i.exec(node.value); if (bad) out.warnings.push({ code: 'html-removed', detail: `<${bad[1]!.toLowerCase()}>` }); }
  });
  const hast = (await processors[lang].run(tree)) as Root;
  walk(hast, { lang, out, slugger: new GithubSlugger(), shift, hl: await highlighterFor([...languages]), footnotes: false, tables: 0 });
  out.html = toHtml(hast, { allowDangerousHtml: true });
  return out;
}

// Expansion of figures and internal links ------------------------------------------------------------------------

export interface FigureToken { file: string; alt: string; caption: string; credit: string; inline: boolean }
/** `link` returns null for a target that exists but is not published; its text is then shown without a link. */
export interface Resolvers { asset(token: FigureToken): string; link(target: string): { href: string; title?: string } | null }
const TOKEN = /<!--wb:(?:(asset|link):([\w-]+)|(end))-->/g;
export function expandHtml(html: string, resolve: Resolvers): string {
  const open: string[] = [];
  return html.replace(TOKEN, (_all, kind: string | undefined, data: string | undefined) => {
    if (!kind) return open.pop() ?? '';
    const value = JSON.parse(Buffer.from(data!, 'base64url').toString('utf8')) as never;
    if (kind === 'asset') return resolve.asset(value as FigureToken);
    const target = resolve.link(value as string);
    if (!target) { open.push('</span>'); return '<span class="link-pending">'; }
    open.push('</a>');
    return `<a href="${escapeHtml(target.href)}"${target.title ? ` title="${escapeHtml(target.title)}"` : ''}>`;
  });
}

// Plain text -----------------------------------------------------------------------------------------------------

/** Text for search, excerpts and reading time. Code is returned separately; maths keeps its source only in `code`. */
export function plainText(source: string): { text: string; code: string; headings: string[]; images: number } {
  const parts: string[] = [], code: string[] = [], headings: string[] = [];
  let images = 0;
  const inline = (node: MdNodes): string => {
    if (node.type === 'inlineMath') { code.push(node.value); return node.value.replace(/\\(?:text|mathrm|mathit)\{([^}]*)\}/g, '$1').replace(/[\\{}$]/g, ''); }
    if (node.type === 'image') { images++; return node.title ? ` ${node.title.replace(/\s\|\s.*$/, '')} ` : ''; }
    if (node.type === 'break') return ' ';
    if (node.type === 'html' || node.type === 'footnoteReference') return '';
    if ('children' in node) return (node.children as MdNodes[]).map(inline).join('');
    return 'value' in node ? node.value : '';
  };
  const block = (node: MdNodes): void => {
    if (node.type === 'code') { if (node.lang !== 'mermaid') code.push(node.value); return; }
    if (node.type === 'math') { code.push(node.value); return; }
    if (node.type === 'heading') headings.push(mdToString(node));
    if (node.type === 'paragraph' || node.type === 'heading' || node.type === 'tableCell') { const t = inline(node).replace(/^\[!\w+\][+-]?\s*/, '').trim(); if (t) parts.push(t); return; }
    if ('children' in node) (node.children as MdNodes[]).forEach(block);
  };
  block(parseMarkdown(source));
  return { text: parts.join('\n'), code: code.join('\n'), headings, images };
}

/** One-line text such as an abstract or description: inline code, maths and emphasis only. */
export function inlineHtml(source: string): string {
  return source.split(/(`[^`\n]+`|\$[^$\n]+\$|\*\*[^*\n]+\*\*)/g).map((part) => {
    if (/^`[^`]+`$/.test(part)) return `<code>${escapeHtml(part.slice(1, -1))}</code>`;
    if (/^\*\*[^*]+\*\*$/.test(part)) return `<strong>${escapeHtml(part.slice(2, -2))}</strong>`;
    if (/^\$[^$\s][^$]*\$$/.test(part)) { try { return katex.renderToString(part.slice(1, -1), { throwOnError: true, strict: false, trust: false }); } catch { return escapeHtml(part); } }
    return escapeHtml(part);
  }).join('');
}
export const inlineText = (source: string) => source.replace(/`([^`\n]+)`/g, '$1').replace(/\*\*([^*\n]+)\*\*/g, '$1').replace(/\$([^$\n]+)\$/g, (_m, tex: string) => tex.replace(/\\(?:text|mathrm)\{([^}]*)\}/g, '$1').replace(/[\\{}]/g, ''));
