/**
 * Every address of the site. Paths are language-neutral and end with a slash, which is how GitHub Pages serves
 * directories. `href` adds the language and the base path the site is published under.
 */
import type { Lang } from './lang.ts';

/** "" for a site at the root of its domain, "/repo" for a project site. Plain Node scripts have no base. */
export const BASE = (import.meta.env?.BASE_URL ?? '/').replace(/\/+$/, '');

export const paths = {
  home: '/',
  notes: '/notes/',
  projects: '/projects/',
  note: (slug: string) => `/notes/${slug}/`,
  column: (slug: string) => `/notes/columns/${slug}/`,
  /** A project's address is also the address of its first documentation page, the overview. */
  project: (slug: string) => `/projects/${slug}/`,
  page: (project: string, slug: string) => `/projects/${project}/${slug}/`,
};
export const href = (lang: Lang, path: string) => `${BASE}/${lang}${path}`;
/** A file that does not belong to a language: feeds, the search index, files in `public/`. */
export const fileHref = (path: string) => `${BASE}${path}`;
/** Note slugs that would collide with fixed routes. */
export const RESERVED_NOTE_SLUGS = ['columns', 'rss.xml'];
