/**
 * Reads the site's content from the `content/` folder. Content is managed with files and Git: there is no database.
 *
 *   content/site.json                        identity and homepage text
 *   content/tags.json                        names of tags in both languages
 *   content/notes/<column>/column.json       a column: an ordered series of notes
 *   content/notes/<column>/<NN-slug>/        a note in that column: meta.json, zh.md, en.md, assets/
 *   content/notes/<slug>/                    a note that belongs to no column
 *   content/projects/<slug>/                 project.json, pages/<page>/{zh,en}.md, assets/
 *
 * Every file is validated here, so a mistake stops the build with a message that names the file.
 * This module only needs Node, so the scripts in `scripts/` use it as well.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { z } from 'astro/zod';
import { LANGS, type Lang, type Localized } from './lang.ts';
import { RESERVED_NOTE_SLUGS } from './routes.ts';

export const FIGURE_ORIGINS = ['own', 'redrawn', 'repository', 'eth-ddca', 'harris-harris', 'patterson-hennessy', 'cmu-15213'] as const;
/** Figures of these origins are the owner's own work. Every other origin is third-party and needs a credit. */
export const OWN_ORIGINS: readonly string[] = ['own', 'redrawn', 'repository'];

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'use lowercase letters, digits and single hyphens');
const localized = z.object({ zh: z.string().optional(), en: z.string().optional() }).strict().refine((v) => !!(v.zh?.trim() || v.en?.trim()), 'needs text in at least one language');
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'use the form YYYY-MM-DD').refine((v) => !Number.isNaN(Date.parse(`${v}T00:00:00Z`)), 'is not a date');
const figure = z.object({ file: z.string().regex(/^assets\/[a-z0-9][a-z0-9.-]*\.(?:png|jpe?g|svg|webp|gif)$/, 'use assets/<lowercase-name>.<png|jpg|svg|webp|gif>'), origin: z.enum(FIGURE_ORIGINS) }).strict();

const siteSchema = z.object({
  name: z.string().min(1), author: z.string().min(1), github: z.url(), defaultLang: z.enum(LANGS),
  tagline: localized, intro: localized, about: localized.optional(),
  interests: z.object({ zh: z.array(z.string()), en: z.array(z.string()) }).strict(),
}).strict();
const columnSchema = z.object({ order: z.number().int(), title: localized, description: localized, intro: localized.optional() }).strict();
const noteSchema = z.object({
  slug, order: z.number().int().default(0), date: day, updated: day.optional(), draft: z.boolean().default(false),
  title: localized, abstract: localized.optional(), tags: z.array(slug).default([]),
  related: z.array(slug).default([]), relatedProjects: z.array(slug).default([]), figures: z.array(figure).default([]),
}).strict();
const releaseSchema = z.object({
  version: z.string().min(1), date: day.optional(), page: z.url(),
  asset: z.object({ name: z.string(), url: z.url(), size: z.number().int().positive().optional(), sha256: z.string().optional() }).strict().optional(),
}).strict();
const projectSchema = z.object({
  slug, order: z.number().int(), draft: z.boolean().default(false),
  title: localized, description: localized, category: localized, stack: z.array(z.string()).default([]),
  github: z.url(), release: releaseSchema.nullable().default(null), cover: z.string().nullable().default(null), coverAlt: localized.optional(),
  pages: z.array(z.object({ slug, title: localized, summary: localized }).strict()).min(1), figures: z.array(figure).default([]),
}).strict();

export type Site = z.infer<typeof siteSchema>;
export type Figure = z.infer<typeof figure>;
export type Release = z.infer<typeof releaseSchema>;
export type Body = Partial<Record<Lang, string>>;
export interface Column { slug: string; order: number; title: Localized; description: Localized; intro: Localized }
export interface Note {
  slug: string; column: string | null; order: number; date: number; updated: number | null; draft: boolean;
  title: Localized; abstract: Localized; tags: string[]; related: string[]; relatedProjects: string[]; figures: Figure[];
  /** Folder of the note, relative to the project root, with forward slashes. Images are relative to it. */
  dir: string; body: Body;
}
export interface ProjectPage { slug: string; title: Localized; summary: Localized; body: Body }
export interface Project {
  slug: string; order: number; draft: boolean; title: Localized; description: Localized; category: Localized; stack: string[];
  github: string; release: Release | null; cover: string | null; coverAlt: Localized; pages: ProjectPage[]; figures: Figure[]; dir: string;
}
export interface Content { site: Site; tags: Record<string, Localized>; columns: Column[]; notes: Note[]; projects: Project[] }

export class ContentError extends Error {
  problems: string[];
  constructor(problems: string[]) {
    super(`The content has ${problems.length} problem(s):\n${problems.map((p) => `  - ${p}`).join('\n')}`);
    this.name = 'ContentError';
    this.problems = problems;
  }
}

const time = (value: string) => Date.parse(`${value}T00:00:00Z`);
const posix = (p: string) => p.split(path.sep).join('/');
const folders = (dir: string) => (existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort() : []);

/**
 * Reads and validates everything. Drafts (`"draft": true`) are left out unless `drafts` is set, but they still count
 * as existing, so a link to a draft is not a mistake: it is simply not shown as a link until the draft is published.
 */
export function loadContent(root = path.resolve('content'), options: { drafts?: boolean } = {}): Content & { draftNotes: Set<string>; draftProjects: Set<string> } {
  const problems: string[] = [], base = path.dirname(root);
  const label = (file: string) => posix(path.relative(base, file));
  function read<S extends z.ZodType>(file: string, schema: S): z.infer<S> | null {
    if (!existsSync(file)) { problems.push(`${label(file)}: file is missing`); return null; }
    let data: unknown;
    try { data = JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, '')); } catch (e) { problems.push(`${label(file)}: not valid JSON (${e instanceof Error ? e.message : e})`); return null; }
    const result = schema.safeParse(data);
    if (result.success) return result.data;
    for (const issue of result.error.issues) problems.push(`${label(file)}: ${issue.path.join('.') || 'file'}: ${issue.message}`);
    return null;
  }
  function body(dir: string): Body {
    const out: Body = {};
    for (const lang of LANGS) {
      const file = path.join(dir, `${lang}.md`);
      if (existsSync(file)) { const text = readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'); if (text.trim()) out[lang] = text; }
    }
    if (!out.zh && !out.en) problems.push(`${label(dir)}: needs zh.md or en.md`);
    return out;
  }

  const site = read(path.join(root, 'site.json'), siteSchema);
  const tags = read(path.join(root, 'tags.json'), z.record(slug, localized)) ?? {};
  const columns: Column[] = [], notes: Note[] = [], projects: Project[] = [];

  function note(dir: string, column: string | null) {
    const meta = read(path.join(dir, 'meta.json'), noteSchema);
    if (!meta) return;
    const where = label(dir), folder = path.basename(dir);
    if (folder !== meta.slug && !folder.endsWith(`-${meta.slug}`)) problems.push(`${where}: the folder name must be the slug "${meta.slug}", optionally after a number (08-${meta.slug})`);
    if (RESERVED_NOTE_SLUGS.includes(meta.slug)) problems.push(`${where}: "${meta.slug}" is a reserved address`);
    for (const f of meta.figures) if (!existsSync(path.join(dir, f.file))) problems.push(`${where}: figure ${f.file} is listed in meta.json but does not exist`);
    notes.push({ ...meta, abstract: meta.abstract ?? {}, column, date: time(meta.date), updated: meta.updated ? time(meta.updated) : null, dir: posix(path.relative(base, dir)), body: body(dir) });
  }
  const notesRoot = path.join(root, 'notes');
  for (const name of folders(notesRoot)) {
    const dir = path.join(notesRoot, name);
    if (existsSync(path.join(dir, 'column.json'))) {
      const meta = read(path.join(dir, 'column.json'), columnSchema);
      if (!slug.safeParse(name).success) problems.push(`${label(dir)}: a column folder is its address; use lowercase letters, digits and hyphens`);
      if (meta) columns.push({ slug: name, order: meta.order, title: meta.title, description: meta.description, intro: meta.intro ?? {} });
      for (const child of folders(dir)) if (child !== 'assets') note(path.join(dir, child), name);
    } else if (existsSync(path.join(dir, 'meta.json'))) note(dir, null);
    else problems.push(`${label(dir)}: needs column.json (a column) or meta.json (a note)`);
  }

  const projectsRoot = path.join(root, 'projects');
  for (const name of folders(projectsRoot)) {
    const dir = path.join(projectsRoot, name), meta = read(path.join(dir, 'project.json'), projectSchema);
    if (!meta) continue;
    const where = label(dir);
    if (meta.slug !== name) problems.push(`${where}: the folder name must be the slug "${meta.slug}"`);
    if (meta.cover && !existsSync(path.join(dir, meta.cover))) problems.push(`${where}: cover ${meta.cover} does not exist`);
    for (const f of meta.figures) if (!existsSync(path.join(dir, f.file))) problems.push(`${where}: figure ${f.file} is listed in project.json but does not exist`);
    for (const folder of folders(path.join(dir, 'pages'))) if (!meta.pages.some((p) => p.slug === folder)) problems.push(`${where}: pages/${folder} is not listed in project.json`);
    const seen = new Set<string>();
    for (const page of meta.pages) { if (seen.has(page.slug)) problems.push(`${where}: page "${page.slug}" is listed twice`); seen.add(page.slug); }
    projects.push({ ...meta, coverAlt: meta.coverAlt ?? {}, dir: posix(path.relative(base, dir)), pages: meta.pages.map((page) => ({ ...page, body: body(path.join(dir, 'pages', page.slug)) })) });
  }

  // Relations between files.
  const count = <T,>(list: T[], key: (item: T) => string) => { const n = new Map<string, number>(); for (const item of list) n.set(key(item), (n.get(key(item)) ?? 0) + 1); return n; };
  for (const [s, n] of count(notes, (x) => x.slug)) if (n > 1) problems.push(`notes: the slug "${s}" is used by ${n} notes`);
  for (const [s, n] of count(notes.filter((x) => x.column), (x) => `${x.column} order ${x.order}`)) if (n > 1) problems.push(`notes: column ${s} is used by ${n} notes`);
  for (const [s, n] of count(projects, (x) => String(x.order))) if (n > 1) problems.push(`projects: order ${s} is used by ${n} projects`);
  const noteSlugs = new Set(notes.map((x) => x.slug)), projectSlugs = new Set(projects.map((x) => x.slug));
  for (const n of notes) {
    for (const r of n.related) if (!noteSlugs.has(r)) problems.push(`${n.dir}: related note "${r}" does not exist`);
    for (const r of n.relatedProjects) if (!projectSlugs.has(r)) problems.push(`${n.dir}: related project "${r}" does not exist`);
    for (const tag of n.tags) if (!tags[tag]) problems.push(`${n.dir}: tag "${tag}" has no name in content/tags.json`);
  }
  if (problems.length || !site) throw new ContentError(problems);

  const shown = <T extends { draft: boolean }>(list: T[]) => (options.drafts ? list : list.filter((x) => !x.draft));
  return {
    site, tags,
    columns: columns.sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug)),
    notes: shown(notes), projects: shown(projects).sort((a, b) => a.order - b.order),
    draftNotes: new Set(notes.filter((x) => x.draft).map((x) => x.slug)), draftProjects: new Set(projects.filter((x) => x.draft).map((x) => x.slug)),
  };
}

let cache: { at: number; value: ReturnType<typeof loadContent> } | undefined;
/** The content of this build. The dev server reads it again when a moment has passed, so edits show on reload. */
export function getContent() {
  const dev = !!import.meta.env?.DEV;
  if (!cache || (dev && Date.now() - cache.at > 500)) cache = { at: Date.now(), value: loadContent(undefined, { drafts: dev }) };
  return cache.value;
}
