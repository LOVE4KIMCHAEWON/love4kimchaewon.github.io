/**
 * The written part of the PRISM-V section, read from `content/prism-v/`. It only needs Node, like `lib/content.ts`.
 *
 *   modules/<name>.md        reference text of one hardware module, both languages in one file, cut by `=== section`
 *   <page>/{zh,en}.md        any other page: `# Title`, `> summary`, then Markdown with the directives of render.ts
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { LANGS, type Lang } from '../lib/lang.ts';

export type Both = Record<Lang, string>;
const ROOT = path.resolve('content/prism-v');
const cache = new Map<string, { at: number; value: unknown }>();
/** Parsed once in a build. While writing, a changed file is read again. */
function parsed<T>(file: string, parse: (source: string) => T): T {
  const full = path.join(ROOT, file), at = statSync(full).mtimeMs, old = cache.get(file);
  if (old?.at === at) return old.value as T;
  try {
    const value = parse(readFileSync(full, 'utf8').replace(/\r\n?/g, '\n'));
    cache.set(file, { at, value });
    return value;
  } catch (error) { throw new Error(`content/prism-v/${file}: ${error instanceof Error ? error.message : error}`); }
}

export interface PageText { title: string; summary: string; body: string }
const parsePage = (source: string): PageText => {
  const m = /^# (.+)\n+> (.+)\n([\s\S]*)$/.exec(source.trimStart());
  if (!m) throw new Error('a page starts with "# Title" and "> summary"');
  return { title: m[1]!.trim(), summary: m[2]!.trim(), body: m[3]!.trim() };
};
export const hasPage = (part: string) => LANGS.every((lang) => existsSync(path.join(ROOT, part, `${lang}.md`)));
export const pageText = (part: string, lang: Lang): PageText => parsed(`${part}/${lang}.md`, parsePage);

export const SECTIONS = ['why', 'how', 'circuit', 'flow', 'state', 'timing', 'tradeoffs', 'verification'] as const;
export type Section = (typeof SECTIONS)[number];
export interface ModuleText {
  title: Both; summary: Both;
  sections: Partial<Record<Section, Both>>;
  ports: Map<string, Both>; params: Map<string, Both>;
  /** English description of an injected fault to its Chinese translation. */
  faults: Map<string, string>;
}
const parseModule = (source: string): ModuleText => {
  const parts = new Map(source.split(/^=== /m).slice(1).map((chunk) => { const end = chunk.indexOf('\n'); return [chunk.slice(0, end).trim(), chunk.slice(end + 1).trim()] as const; }));
  const rows = (name: string, columns: number) => (parts.get(name) ?? '').split('\n').filter((line) => line.trim()).map((line) => {
    const cells = line.split(' | ').map((cell) => cell.trim());
    if (cells.length !== columns) throw new Error(`"${name}" needs ${columns} columns: ${line.slice(0, 80)}`);
    return cells;
  });
  const both = (name: string): Both | undefined => {
    const text = parts.get(name);
    if (text === undefined) return undefined;
    const [zh, en, more] = text.split(/^---$/m);
    if (!zh?.trim() || !en?.trim() || more !== undefined) throw new Error(`"${name}" needs Chinese, a line "---", then English`);
    return { zh: zh.trim(), en: en.trim() };
  };
  const [zh, en] = rows('title', 2)[0] ?? [], summary = both('summary');
  if (!zh || !en || !summary) throw new Error('title or summary is missing');
  return {
    title: { zh, en }, summary,
    sections: Object.fromEntries(SECTIONS.flatMap((name) => { const text = both(name); return text ? [[name, text]] : []; })),
    ports: new Map(rows('ports', 3).map((c) => [c[0]!, { zh: c[1]!, en: c[2]! }])),
    params: new Map(rows('params', 3).map((c) => [c[0]!, { zh: c[1]!, en: c[2]! }])),
    faults: new Map(rows('faults', 2).map((c) => [c[1]!, c[0]!])),
  };
};
export const hasModule = (name: string) => existsSync(path.join(ROOT, 'modules', `${name}.md`));
export const moduleText = (name: string): ModuleText => parsed(`modules/${name}.md`, parseModule);
