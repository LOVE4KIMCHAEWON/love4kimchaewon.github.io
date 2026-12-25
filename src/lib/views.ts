import { entries, route, articleText } from '../prism/index.ts';
/** What the pages show, in one language. Pure functions over the content; they only need Node. */
import { getContent, type Note, type Project, type Release } from './content.ts';
import { LANGS, pick, t, type Lang } from './lang.ts';
import { INTERNAL_LINK, inlineText, plainText } from './markdown.ts';
import { href, paths } from './routes.ts';
import type { SearchDoc } from './search.ts';
import { readingMinutes } from './text.ts';

export interface TagView { id: string; label: string; count?: number }
export interface ColumnRef { slug: string; title: string; href: string }
export interface Entry { title: string; href: string }
export interface NoteCard {
  slug: string; href: string; title: string; abstract: string; column: ColumnRef | null; order: number; minutes: number;
  date: number; updated: number | null; tags: TagView[]; draft: boolean;
  /** Language of the text that is shown. It differs from the page language when a translation does not exist yet. */
  textLang: Lang; langs: Lang[];
}
export interface ColumnCard { slug: string; href: string; title: string; description: string; intro: string; minutes: number; notes: NoteCard[] }
export interface ProjectCard {
  slug: string; href: string; title: string; description: string; category: string; stack: string[]; github: string; release: Release | null;
  /** Key of the cover image, see `imageKey`. */
  cover: string | null; coverAlt: string; pages: Entry[]; draft: boolean;
}
export interface RelatedCard { kind: 'note' | 'project'; href: string; title: string; note: string }

/** Key of an image of a note or project, as the image index in `images.ts` knows it. */
export const imageKey = (dir: string, file: string) => `/${dir}/${file}`;

const minutesOf = new Map<string, number>();
function minutes(source: string): number {
  let n = minutesOf.get(source);
  if (n === undefined) { const plain = plainText(source); n = readingMinutes(plain.text, plain.images); minutesOf.set(source, n); }
  return n;
}
const langsOf = (body: Partial<Record<Lang, string>>) => LANGS.filter((l) => !!body[l]);
/** The body in the wanted language, or in the language that exists. */
export function bodyFor(body: Partial<Record<Lang, string>>, lang: Lang): { text: string; lang: Lang } {
  const found = pick(body, lang);
  return found.text ? found : { text: '', lang };
}

export const tagView = (id: string, lang: Lang): TagView => ({ id, label: t(getContent().tags[id], lang) || id });
const columnRef = (slug: string | null, lang: Lang): ColumnRef | null => {
  const column = slug ? getContent().columns.find((c) => c.slug === slug) : undefined;
  return column ? { slug: column.slug, title: t(column.title, lang), href: href(lang, paths.column(column.slug)) } : null;
};
function noteCard(note: Note, lang: Lang): NoteCard {
  const text = bodyFor(note.body, lang);
  return {
    slug: note.slug, href: href(lang, paths.note(note.slug)), title: t(note.title, lang), abstract: t(note.abstract, lang), column: columnRef(note.column, lang),
    order: note.order, minutes: minutes(text.text), date: note.date, updated: note.updated, tags: note.tags.map((id) => tagView(id, lang)), draft: note.draft,
    textLang: text.lang, langs: langsOf(note.body),
  };
}

/** Every note, newest first. Notes of the same day keep the order of their column. */
export function noteCards(lang: Lang): NoteCard[] {
  const { notes, columns } = getContent(), rank = new Map(columns.map((c, i) => [c.slug, i]));
  return [...notes].sort((a, b) => b.date - a.date || (rank.get(a.column ?? '') ?? 999) - (rank.get(b.column ?? '') ?? 999) || a.order - b.order || a.slug.localeCompare(b.slug)).map((n) => noteCard(n, lang));
}
/** Recently published or updated. One large column must not fill the list, so a column contributes at most `perColumn`. */
export function recentNotes(lang: Lang, size: number, perColumn = 3): NoteCard[] {
  const seen = new Map<string, number>();
  return noteCards(lang).sort((a, b) => (b.updated ?? b.date) - (a.updated ?? a.date)).filter((n) => {
    const key = n.column?.slug ?? `note:${n.slug}`, count = (seen.get(key) ?? 0) + 1;
    seen.set(key, count);
    return count <= perColumn;
  }).slice(0, size);
}
export function columnCards(lang: Lang): ColumnCard[] {
  const { notes, columns } = getContent();
  return columns.map((c) => {
    const own = notes.filter((n) => n.column === c.slug).sort((a, b) => a.order - b.order).map((n) => noteCard(n, lang));
    return { slug: c.slug, href: href(lang, paths.column(c.slug)), title: t(c.title, lang), description: t(c.description, lang), intro: t(c.intro, lang), minutes: own.reduce((n, x) => n + x.minutes, 0), notes: own };
  });
}
export function tagsInUse(lang: Lang): TagView[] {
  const counts = new Map<string, number>();
  for (const note of getContent().notes) for (const tag of note.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([id, count]) => ({ ...tagView(id, lang), count }));
}

export function getNote(lang: Lang, slug: string) {
  const { notes, site } = getContent(), note = notes.find((n) => n.slug === slug);
  if (!note) return null;
  const card = noteCard(note, lang), siblings = note.column ? columnCards(lang).find((c) => c.slug === note.column)?.notes ?? [] : [], at = siblings.findIndex((n) => n.slug === slug);
  return {
    card, body: bodyFor(note.body, lang).text, dir: note.dir, author: site.author, index: at + 1, total: siblings.length,
    prev: at > 0 ? siblings[at - 1]! : null, next: at >= 0 && at < siblings.length - 1 ? siblings[at + 1]! : null,
    related: related(note, lang),
  };
}
function related(note: Note, lang: Lang): RelatedCard[] {
  const { notes, projects } = getContent();
  return [
    ...note.related.flatMap((slug) => { const n = notes.find((x) => x.slug === slug); return n && n.slug !== note.slug ? [{ kind: 'note' as const, href: href(lang, paths.note(n.slug)), title: t(n.title, lang), note: columnRef(n.column, lang)?.title ?? '' }] : []; }),
    ...note.relatedProjects.flatMap((slug) => { const p = projects.find((x) => x.slug === slug); return p ? [{ kind: 'project' as const, href: href(lang, paths.project(p.slug)), title: t(p.title, lang), note: '' }] : []; }),
  ];
}

/** The first page of a project is its overview and lives at the project's own address. */
const pageHref = (p: Project, index: number, lang: Lang) => href(lang, index === 0 ? paths.project(p.slug) : paths.page(p.slug, p.pages[index]!.slug));
const projectCard = (p: Project, lang: Lang): ProjectCard => ({
  slug: p.slug, href: href(lang, paths.project(p.slug)), title: t(p.title, lang), description: t(p.description, lang), category: t(p.category, lang), stack: p.stack, github: p.github, release: p.release,
  cover: p.cover ? imageKey(p.dir, p.cover) : null, coverAlt: t(p.coverAlt, lang), draft: p.draft,
  pages: p.pages.map((page, i) => ({ title: t(page.title, lang), href: pageHref(p, i, lang) })),
});
export const projectCards = (lang: Lang): ProjectCard[] => getContent().projects.map((p) => projectCard(p, lang));
/** `pageSlug` is undefined for the overview. */
export function getProjectPage(lang: Lang, slug: string, pageSlug: string | undefined) {
  const project = getContent().projects.find((p) => p.slug === slug);
  if (!project) return null;
  const at = pageSlug ? project.pages.findIndex((p, i) => i > 0 && p.slug === pageSlug) : 0, page = project.pages[at];
  if (!page) return null;
  const card = projectCard(project, lang), nav = project.pages.map((p, i) => ({ slug: p.slug, title: t(p.title, lang), href: pageHref(project, i, lang) })), text = bodyFor(page.body, lang);
  return {
    project: card, dir: project.dir, nav, isOverview: at === 0,
    page: { slug: page.slug, title: t(page.title, lang), summary: t(page.summary, lang), body: text.text, textLang: text.lang, langs: langsOf(page.body) },
    prev: at > 0 ? nav[at - 1]! : null, next: at < nav.length - 1 ? nav[at + 1]! : null,
  };
}

/** Every page of the site, as an address without the language. */
export function allPaths(): string[] {
  const { notes, columns, projects } = getContent();
  return [...entries("en").map(p => route(p.part)), paths.home, paths.notes, ...columns.map((c) => paths.column(c.slug)), ...notes.map((n) => paths.note(n.slug)), paths.projects,
    ...projects.flatMap((p) => p.pages.map((page, i) => (i === 0 ? paths.project(p.slug) : paths.page(p.slug, page.slug))))];
}

/** What search looks through: every note and every page of project documentation, in the language of the reader. */
export function searchDocs(lang: Lang): SearchDoc[] {
  const { notes, projects } = getContent(), docs: SearchDoc[] = [];
  for (const note of notes) {
    const card = noteCard(note, lang), plain = plainText(bodyFor(note.body, lang).text);
    docs.push({
      href: card.href, section: 'notes', label: card.column?.title ?? (lang === 'zh' ? '笔记' : 'Note'), title: card.title, summary: inlineText(card.abstract),
      headings: plain.headings.join('\n'), tags: card.tags.map((tag) => tag.label).join(' '), text: plain.text, code: plain.code,
    });
  }
  for (const project of projects) project.pages.forEach((page, i) => {
    const plain = plainText(bodyFor(page.body, lang).text), name = t(project.title, lang), title = t(page.title, lang);
    docs.push({
      href: pageHref(project, i, lang), section: 'projects', label: i === 0 ? (lang === 'zh' ? '项目' : 'Project') : name, title: i === 0 ? name : title,
      summary: i === 0 ? t(project.description, lang) : t(page.summary, lang), headings: plain.headings.join('\n'), tags: i === 0 ? project.stack.join(' ') : '', text: plain.text, code: plain.code,
    });
  });
  for (const item of entries(lang)) docs.push({
    href: href(lang, route(item.part)), section: 'projects', label: 'PRISM-V', title: item.title,
    summary: item.description, headings: '', tags: item.tags, text: articleText(item.part, lang), code: '',
  });
  return docs;
}

export type LinkTarget = { href: string; title: string } | 'draft' | null;
/** Resolves `article:slug#heading`. `'draft'` is a target that exists but is not published; `null` does not exist. */
export function resolveLink(lang: Lang, target: string): LinkTarget {
  const m = INTERNAL_LINK.exec(target);
  if (!m) return null;
  const content = getContent(), [, scheme, key = '', hash = ''] = m;
  if (scheme === 'column') { const c = content.columns.find((x) => x.slug === key); return c ? { href: href(lang, paths.column(c.slug)) + hash, title: t(c.title, lang) } : null; }
  if (scheme === 'project') {
    const [head = '', sub] = key.split('/'), p = content.projects.find((x) => x.slug === head);
    if (!p) return content.draftProjects.has(head) ? 'draft' : null;
    if (!sub) return { href: href(lang, paths.project(p.slug)) + hash, title: t(p.title, lang) };
    const at = p.pages.findIndex((x) => x.slug === sub), page = p.pages[at];
    return page ? { href: pageHref(p, at, lang) + hash, title: t(page.title, lang) } : null;
  }
  const n = content.notes.find((x) => x.slug === key);
  if (!n) return content.draftNotes.has(key) ? 'draft' : null;
  return { href: href(lang, paths.note(n.slug)) + hash, title: t(n.title, lang) };
}
