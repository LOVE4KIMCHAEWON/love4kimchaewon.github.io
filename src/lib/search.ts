/**
 * Full-text search without a server. The build writes one small JSON file per language with the plain text of every
 * published page; the browser loads it when search is first opened and scans it directly.
 *
 * Chinese has no spaces between words, so a Chinese term matches anywhere in the text. A Latin term matches at the
 * start of a word, which finds "pipelining" for "pipelin" but not "locate" for "cat". Several terms must all match.
 * This file has no dependencies and is used by the page, the build and the tests alike.
 */
export interface SearchDoc {
  href: string;
  /** Section the page belongs to; it decides the accent colour of a result. */
  section: 'notes' | 'projects';
  /** Shown beside the title, for example "Article · DDCA Column". */
  label: string;
  title: string;
  summary: string;
  headings: string;
  tags: string;
  text: string;
  code: string;
}
export interface Part { text: string; hit: boolean }
export interface Hit { href: string; section: SearchDoc['section']; label: string; title: Part[]; excerpt: Part[]; score: number }

const CJK = '\\u3040-\\u30ff\\u3400-\\u9fff\\uf900-\\ufaff\\uac00-\\ud7af';
const TERM = new RegExp(`([${CJK}]+)|((?:(?![${CJK}])[\\p{L}\\p{N}_])+)`, 'gu');
const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const fold = (s: string) => s.normalize('NFKC').toLowerCase();

export interface Term { text: string; cjk: boolean }
/** The words of a query. Punctuation separates terms; a run of Chinese characters is one term. */
export function parseQuery(input: string): Term[] {
  const terms: Term[] = [];
  for (const m of fold(input).slice(0, 120).matchAll(TERM)) {
    if (terms.length >= 10) break;
    const text = (m[1] ?? m[2])!;
    if (!terms.some((term) => term.text === text)) terms.push({ text, cjk: !!m[1] });
  }
  return terms;
}

/** A short passage around the first match, split so the page can highlight matches without building HTML by hand. */
export function excerpt(text: string, needles: string[], size = 150): Part[] {
  const flat = text.replace(/\s+/g, ' ').trim();
  const usable = needles.filter(Boolean).sort((a, b) => b.length - a.length);
  const re = usable.length ? new RegExp(usable.map(escapeRegExp).join('|'), 'giu') : null;
  const first = re ? flat.search(re) : -1;
  let start = Math.max(0, (first < 0 ? 0 : first) - Math.floor(size / 3));
  if (start > 0) { const gap = flat.slice(start, start + 14).search(/[\s，。；、,.;]/); if (gap >= 0) start += gap + 1; }
  const window = flat.slice(start, start + size);
  const parts: Part[] = start > 0 ? [{ text: '…', hit: false }] : [];
  let at = 0;
  if (re) for (const m of window.matchAll(re)) {
    if (m.index > at) parts.push({ text: window.slice(at, m.index), hit: false });
    parts.push({ text: m[0], hit: true });
    at = m.index + m[0].length;
  }
  if (at < window.length) parts.push({ text: window.slice(at), hit: false });
  if (start + size < flat.length) parts.push({ text: '…', hit: false });
  return parts;
}

type Field = 'title' | 'headings' | 'tags' | 'summary' | 'label' | 'text' | 'code';
/** How much one match in a field is worth, and how many matches in that field count. */
const WEIGHT: Record<Field, [number, number]> = { title: [12, 1], headings: [5, 2], tags: [5, 1], summary: [4, 1], label: [2, 1], text: [1, 6], code: [0.5, 4] };
const FIELDS = Object.keys(WEIGHT) as Field[];
export interface Index { docs: SearchDoc[]; folded: Record<Field, string>[] }
export const buildIndex = (docs: SearchDoc[]): Index => ({ docs, folded: docs.map((doc) => Object.fromEntries(FIELDS.map((f) => [f, fold(doc[f])])) as Record<Field, string>) });

function occurrences(haystack: string, term: Term, most: number): number {
  if (!haystack) return 0;
  if (term.cjk) { let n = 0; for (let at = haystack.indexOf(term.text); at >= 0 && n < most; at = haystack.indexOf(term.text, at + term.text.length)) n++; return n; }
  const re = new RegExp(`(?<![\\p{L}\\p{N}_])${escapeRegExp(term.text)}`, 'gu');
  let n = 0;
  while (n < most && re.exec(haystack)) n++;
  return n;
}

export function search(index: Index, query: string, limit = 12): { total: number; hits: Hit[] } {
  const terms = parseQuery(query);
  if (!terms.length) return { total: 0, hits: [] };
  const scored: { at: number; score: number; matched: number; inText: boolean; inCode: boolean }[] = [];
  index.folded.forEach((fields, at) => {
    let score = 0, matched = 0, inText = false, inCode = false;
    for (const term of terms) {
      let found = 0;
      for (const field of FIELDS) {
        const n = occurrences(fields[field], term, WEIGHT[field][1]);
        if (!n) continue;
        found += n * WEIGHT[field][0];
        if (field === 'text') inText = true;
        if (field === 'code') inCode = true;
      }
      if (found) { matched++; score += found; }
    }
    if (matched) scored.push({ at, score, matched, inText, inCode });
  });
  // Pages with every term come first. If there are none, pages with some of the terms are better than nothing.
  const complete = scored.filter((s) => s.matched === terms.length), chosen = (complete.length ? complete : scored).sort((a, b) => b.matched - a.matched || b.score - a.score || a.at - b.at);
  const needles = terms.map((term) => term.text);
  return {
    total: chosen.length,
    hits: chosen.slice(0, limit).map((s) => {
      const doc = index.docs[s.at]!;
      return { href: doc.href, section: doc.section, label: doc.label, score: s.score, title: excerpt(doc.title, needles, 400), excerpt: excerpt(s.inText ? doc.text : s.inCode ? doc.code : doc.summary || doc.text, needles) };
    }),
  };
}
