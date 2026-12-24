/**
 * Checks the content before it is built: `npm run check:content [-- <filter>]`.
 *
 * It renders every page with the site's renderer and compares both languages, so a missing figure, a broken formula,
 * a dead internal link or a section that exists in only one language is found here and not by a reader.
 */
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { visit } from 'unist-util-visit';
import { ContentError, OWN_ORIGINS, loadContent, type Body, type Figure } from '../src/lib/content.ts';
import { LANGS, type Lang, type Localized } from '../src/lib/lang.ts';
import { ASSET_PATH, INTERNAL_LINK, isKnownCallout, parseMarkdown, plainText, renderMarkdown } from '../src/lib/markdown.ts';

interface Unit { key: string; label: string; body: Body; figures: Figure[]; dir: string; texts: [string, Localized][] }
interface Shape { headings: number[]; figures: string[]; code: string[]; math: number; callouts: string[]; tables: string[]; lists: number; ids: Set<string>; links: string[]; chars: number }

/** Things that must never be published: they would tell where the text was written, or let someone in. */
const PRIVATE: [RegExp, string][] = [
  [/\b[A-Za-z]:[\\/](?!\/)[\w一-鿿]/, 'absolute Windows path'],
  [/(?:^|[\s"'(])\/(?:home|Users|mnt|h)\/[\w.-]+/, 'absolute local path'],
  [/Pasted image \d+/, 'private source file name'],
  [/\b[\w.+-]+@(?!example\.)[\w-]+\.[a-z]{2,}\b/i, 'e-mail address'],
  [/\b(?:ghp|gho|sk|xox[bp])[-_][A-Za-z0-9_-]{16,}/, 'credential-like string'],
];

const filter = process.argv[2] ?? '', problems: string[] = [], notes: string[] = [];
let content: ReturnType<typeof loadContent>;
try { content = loadContent(undefined, { drafts: true }); } catch (error) {
  if (!(error instanceof ContentError)) throw error;
  console.log(error.message);
  process.exit(1);
}

const bilingual = (label: string, field: string, value: Localized | undefined) => { for (const l of LANGS) if (!value?.[l]?.trim()) notes.push(`${label}: ${field} has no ${l} text; the other language is shown instead`); };
const units: Unit[] = [];
for (const column of content.columns) { bilingual(`notes/${column.slug}`, 'title', column.title); bilingual(`notes/${column.slug}`, 'description', column.description); }
for (const note of content.notes) units.push({ key: `article:${note.slug}`, label: note.dir.replace(/^content\//, ''), body: note.body, figures: note.figures, dir: note.dir, texts: [['title', note.title], ...(LANGS.some((l) => note.abstract[l]) ? [['abstract', note.abstract] as [string, Localized]] : [])] });
for (const project of content.projects) {
  const label = project.dir.replace(/^content\//, '');
  for (const [field, value] of [['title', project.title], ['description', project.description], ['category', project.category]] as const) bilingual(label, field, value);
  if (project.cover) { bilingual(label, 'coverAlt', project.coverAlt); if (!project.figures.some((f) => f.file === project.cover)) problems.push(`${label}: cover ${project.cover} is not listed under "figures"`); }
  if (!/^https:\/\/github\.com\//.test(project.github)) problems.push(`${label}: "github" is not a GitHub address`);
  for (const page of project.pages) units.push({ key: `project:${project.slug}/${page.slug}`, label: `${label}/pages/${page.slug}`, body: page.body, figures: project.figures, dir: project.dir, texts: [['title', page.title], ['summary', page.summary]] });
}

const code = (source: string) => source.split('\n').map((l) => l.replace(/\s*(?:\/\/|#|;|--|\/\*).*$/, '').replace(/"[^"]*"/g, '""').trimEnd()).filter((l) => l.trim()).join('\n');
const used = new Map<string, Set<string>>();

async function shapeOf(unit: Unit, lang: Lang): Promise<Shape | null> {
  const source = unit.body[lang], label = `${unit.label}/${lang}.md`;
  if (!source) { notes.push(`${label}: does not exist; readers of this language get the other one`); return null; }
  const plain = plainText(source);
  const shape: Shape = { headings: [], figures: [], code: [], math: 0, callouts: [], tables: [], lists: 0, ids: new Set(), links: [], chars: plain.text.length };
  const known = new Map(unit.figures.map((f) => [f.file, f]));
  visit(parseMarkdown(source), (node) => {
    if (node.type === 'heading') { shape.headings.push(node.depth); if (node.depth === 1) problems.push(`${label}:${node.position?.start.line}: contains a first-level heading; the page title is the only one`); }
    if (node.type === 'image') {
      const file = ASSET_PATH.exec(node.url)?.[1];
      shape.figures.push(file ?? node.url);
      if (!file) return; // the renderer reports images from anywhere else
      const figure = known.get(file);
      if (!figure) problems.push(`${label}: figure ${file} is not listed under "figures"`);
      else {
        const set = used.get(unit.dir) ?? new Set<string>(); set.add(file); used.set(unit.dir, set);
        // A figure from a book or a course needs its credit in the caption: "Caption | Credit".
        if (!OWN_ORIGINS.includes(figure.origin) && !/\s\|\s\S/.test(node.title ?? '')) problems.push(`${label}: ${file} comes from ${figure.origin} and needs a credit after " | " in its caption`);
      }
      if (!node.alt?.trim()) problems.push(`${label}: ${node.url} has no alternative text`);
    }
    if (node.type === 'code') { if (!node.lang) problems.push(`${label}:${node.position?.start.line}: code fence without a language`); shape.code.push(`${node.lang}\n${node.lang === 'mermaid' || node.lang === 'text' ? node.value.split('\n').length : code(node.value)}`); }
    if (node.type === 'math' || node.type === 'inlineMath') shape.math++;
    if (node.type === 'table') shape.tables.push(`${node.children.length}x${node.children[0]?.children.length}`);
    if (node.type === 'list') shape.lists++;
    if (node.type === 'html') problems.push(`${label}:${node.position?.start.line}: raw HTML ${node.value.slice(0, 40)}`);
    if (node.type === 'blockquote') { const m = /^>\s*\[!([\w-]+)\]/.exec(source.slice(node.position!.start.offset)); if (m) { shape.callouts.push(m[1]!.toLowerCase()); if (!isKnownCallout(m[1]!)) problems.push(`${label}: unknown callout ${m[1]}`); } }
    if (node.type === 'link' && INTERNAL_LINK.test(node.url)) shape.links.push(node.url);
  });
  for (const text of [source, ...unit.texts.map(([, value]) => value[lang] ?? '')]) for (const [pattern, what] of PRIVATE) { const m = pattern.exec(text); if (m) problems.push(`${label}: ${what}: ${m[0].trim()}`); }
  const rendered = await renderMarkdown(source, { lang });
  for (const w of rendered.warnings) problems.push(`${label}: ${w.code}: ${w.detail}`);
  for (const file of rendered.assets) if (!existsSync(path.join(unit.dir, file))) problems.push(`${label}: image ${file} does not exist`);
  for (const m of rendered.html.matchAll(/<h[2-6] id="([^"]+)"/g)) shape.ids.add(m[1]!);
  return shape;
}

const shapes = new Map<string, Record<Lang, Shape | null>>();
for (const unit of units) {
  for (const [field, value] of unit.texts) bilingual(unit.label, field, value);
  shapes.set(unit.key, { zh: await shapeOf(unit, 'zh'), en: await shapeOf(unit, 'en') });
}

const list = (a: unknown[]) => a.join(' ') || 'none';
const columns = new Set(content.columns.map((c) => c.slug)), projects = new Map(content.projects.map((p) => [p.slug, p]));
for (const unit of units) {
  const { zh, en } = shapes.get(unit.key)!;
  if (zh && en) {
    const differ = (what: string, a: string, b: string) => { if (a !== b) problems.push(`${unit.label}: ${what} differ between zh (${a.slice(0, 160)}) and en (${b.slice(0, 160)})`); };
    differ('heading levels', list(zh.headings), list(en.headings));
    differ('figures', list(zh.figures), list(en.figures));
    differ('callouts', list(zh.callouts), list(en.callouts));
    differ('tables', list(zh.tables), list(en.tables));
    differ('numbers of code blocks', String(zh.code.length), String(en.code.length));
    if (zh.code.length === en.code.length) zh.code.forEach((c, i) => { if (c !== en.code[i]) problems.push(`${unit.label}: code block ${i + 1} is not the same code in both languages`); });
    if (Math.abs(zh.math - en.math) > Math.max(3, zh.math * 0.2)) notes.push(`${unit.label}: formula counts differ (zh ${zh.math}, en ${en.math})`);
    if (zh.lists !== en.lists) notes.push(`${unit.label}: list counts differ (zh ${zh.lists}, en ${en.lists})`);
  }
  for (const lang of LANGS) for (const target of shapes.get(unit.key)![lang]?.links ?? []) {
    const [, scheme, slug = '', hash] = INTERNAL_LINK.exec(target)!, label = `${unit.label}/${lang}.md`;
    if (scheme === 'column') { if (!columns.has(slug)) problems.push(`${label}: ${target} has no such column`); continue; }
    // A link to a project is a link to its first page.
    const key = scheme === 'project' ? `project:${slug.includes('/') ? slug : `${slug}/${projects.get(slug)?.pages[0]?.slug}`}` : `article:${slug}`;
    const both = shapes.get(key), other = both?.[lang] ?? both?.[lang === 'zh' ? 'en' : 'zh'];
    if (!other) problems.push(`${label}: ${target} does not exist`);
    else if (hash && !other.ids.has(decodeURIComponent(hash.slice(1)))) problems.push(`${label}: ${target} has no such section (available: ${[...other.ids].slice(0, 12).join(', ')})`);
  }
}
// Every image file is listed, and every listed image is shown somewhere.
const dirs = new Map<string, Figure[]>([...content.notes.map((n) => [n.dir, n.figures] as const), ...content.projects.map((p) => [p.dir, p.figures] as const)]);
for (const [dir, figures] of dirs) {
  const label = dir.replace(/^content\//, ''), cover = content.projects.find((p) => p.dir === dir)?.cover;
  for (const f of figures) if (!used.get(dir)?.has(f.file) && f.file !== cover) problems.push(`${label}: figure ${f.file} is listed but never used`);
  const folder = path.join(dir, 'assets');
  if (existsSync(folder)) for (const name of readdirSync(folder)) if (!figures.some((f) => f.file === `assets/${name}`)) problems.push(`${label}: assets/${name} is not listed under "figures"`);
}

const shown = (l: string) => !filter || l.includes(filter);
console.log('Text length without code (zh / en), headings, figures, code blocks, formulas:');
for (const unit of units) if (shown(unit.label)) { const { zh, en } = shapes.get(unit.key)!, any = zh ?? en; console.log(`  ${unit.label.padEnd(72)} ${String(zh?.chars ?? 0).padStart(6)} / ${String(en?.chars ?? 0).padStart(6)}  h${any?.headings.length} f${any?.figures.length} c${any?.code.length} m${any?.math}`); }
const failing = problems.filter(shown);
for (const n of notes.filter(shown)) console.log(`note     ${n}`);
for (const p of failing) console.log(`problem  ${p}`);
console.log(failing.length ? `\n${failing.length} problem(s).` : `\nContent check passed: ${content.notes.length} notes in ${content.columns.length} columns, ${content.projects.length} projects with ${content.projects.reduce((n, p) => n + p.pages.length, 0)} pages.`);
process.exit(failing.length ? 1 : 0);
