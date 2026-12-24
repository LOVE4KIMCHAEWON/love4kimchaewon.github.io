/** Tests of the parts that have rules of their own: the content loader, the renderer, links and search. `npm test` */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, describe, test } from 'node:test';
import { ContentError, loadContent } from '../src/lib/content.ts';
import { expandHtml, inlineHtml, plainText, renderMarkdown } from '../src/lib/markdown.ts';
import { href, paths } from '../src/lib/routes.ts';
import { buildIndex, excerpt, parseQuery, search, type SearchDoc } from '../src/lib/search.ts';
import { formatBytes, readingMinutes } from '../src/lib/text.ts';
import { allPaths, columnCards, getNote, getProjectPage, noteCards, resolveLink, searchDocs } from '../src/lib/views.ts';

describe('content loader', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'site-content-'));
  after(() => rmSync(root, { recursive: true, force: true }));
  const file = (dir: string, name: string, value: unknown) => { mkdirSync(path.join(root, dir), { recursive: true }); writeFileSync(path.join(root, dir, name), typeof value === 'string' ? value : JSON.stringify(value)); };
  /** A small, valid site. Each test changes one thing. */
  function site(name: string, change: (put: (dir: string, name: string, value: unknown) => void) => void = () => {}) {
    const put = (dir: string, fileName: string, value: unknown) => file(path.join(name, 'content', dir), fileName, value);
    put('', 'site.json', { name: 'Site', author: 'Author', github: 'https://github.com/example', defaultLang: 'zh', tagline: { zh: '标语' }, intro: { en: 'Intro' }, interests: { zh: [], en: [] } });
    put('', 'tags.json', { cache: { zh: '缓存', en: 'cache' } });
    put('notes/series', 'column.json', { order: 1, title: { en: 'Series' }, description: { en: 'About' } });
    put('notes/series/01-first', 'meta.json', { slug: 'first', order: 1, date: '2026-01-02', title: { en: 'First' }, abstract: { en: 'One' }, tags: ['cache'], related: ['alone'], relatedProjects: ['tool'] });
    put('notes/series/01-first', 'en.md', 'Text of the first note.\n');
    put('notes/series/02-second', 'meta.json', { slug: 'second', order: 2, date: '2026-01-03', draft: true, title: { zh: '第二篇' }, abstract: { zh: '二' } });
    put('notes/series/02-second', 'zh.md', '第二篇的正文。\n');
    put('notes/alone', 'meta.json', { slug: 'alone', date: '2026-01-01', title: { en: 'Alone' } });
    put('notes/alone', 'en.md', 'A note outside every series.\n');
    put('projects/tool', 'project.json', { slug: 'tool', order: 1, title: { en: 'Tool' }, description: { en: 'A tool' }, category: { en: 'CLI' }, github: 'https://github.com/example/tool', pages: [{ slug: 'overview', title: { en: 'Overview' }, summary: { en: 'What it is' } }] });
    put('projects/tool/pages/overview', 'en.md', 'Overview text.\n');
    change(put);
    return path.join(root, name, 'content');
  }
  const problemsOf = (dir: string) => { try { loadContent(dir); return []; } catch (error) { assert.ok(error instanceof ContentError); return error.problems; } };

  test('reads columns, notes in and outside a column, and projects', () => {
    const content = loadContent(site('valid'));
    assert.deepEqual(content.columns.map((c) => c.slug), ['series']);
    assert.deepEqual(content.notes.map((n) => [n.slug, n.column]), [['alone', null], ['first', 'series']]);
    assert.equal(content.notes[1]!.dir, 'content/notes/series/01-first');
    assert.equal(content.notes[1]!.date, Date.UTC(2026, 0, 2));
    assert.equal(content.projects[0]!.pages[0]!.body.en, 'Overview text.\n');
  });
  test('a draft is left out of the site but shown while writing', () => {
    const dir = site('drafts');
    assert.ok(!loadContent(dir).notes.some((n) => n.slug === 'second'));
    assert.ok(loadContent(dir).draftNotes.has('second'));
    assert.ok(loadContent(dir, { drafts: true }).notes.some((n) => n.slug === 'second'));
  });
  test('mistakes are reported with the file they are in', () => {
    const cases: [string, Parameters<typeof site>[1], RegExp][] = [
      ['slug', (put) => put('notes/alone', 'meta.json', { slug: 'Alone Note', date: '2026-01-01', title: { en: 'A' }, abstract: { en: 'B' } }), /notes\/alone\/meta\.json: slug/],
      ['date', (put) => put('notes/alone', 'meta.json', { slug: 'alone', date: '1 Jan 2026', title: { en: 'A' }, abstract: { en: 'B' } }), /meta\.json: date: use the form YYYY-MM-DD/],
      ['unknown-key', (put) => put('notes/alone', 'meta.json', { slug: 'alone', date: '2026-01-01', title: { en: 'A' }, abstract: { en: 'B' }, sources: [] }), /meta\.json.*sources/],
      ['folder', (put) => put('notes/series/03-other', 'meta.json', { slug: 'third', order: 3, date: '2026-01-01', title: { en: 'A' }, abstract: { en: 'B' } }), /folder name must be the slug "third"/],
      ['no-text', (put) => put('notes/empty', 'meta.json', { slug: 'empty', date: '2026-01-01', title: { en: 'A' }, abstract: { en: 'B' } }), /notes\/empty: needs zh\.md or en\.md/],
      ['duplicate', (put) => { put('notes/first', 'meta.json', { slug: 'first', date: '2026-01-01', title: { en: 'A' }, abstract: { en: 'B' } }); put('notes/first', 'en.md', 'x'); }, /slug "first" is used by 2 notes/],
      ['related', (put) => put('notes/alone', 'meta.json', { slug: 'alone', date: '2026-01-01', title: { en: 'A' }, abstract: { en: 'B' }, related: ['nowhere'] }), /related note "nowhere" does not exist/],
      ['tag', (put) => put('notes/alone', 'meta.json', { slug: 'alone', date: '2026-01-01', title: { en: 'A' }, abstract: { en: 'B' }, tags: ['unnamed'] }), /tag "unnamed" has no name/],
      ['figure', (put) => put('notes/alone', 'meta.json', { slug: 'alone', date: '2026-01-01', title: { en: 'A' }, abstract: { en: 'B' }, figures: [{ file: 'assets/missing.png', origin: 'own' }] }), /figure assets\/missing\.png is listed in meta\.json but does not exist/],
      ['page', (put) => put('projects/tool/pages/extra', 'en.md', 'x'), /pages\/extra is not listed in project\.json/],
      ['reserved', (put) => { put('notes/columns', 'meta.json', { slug: 'columns', date: '2026-01-01', title: { en: 'A' }, abstract: { en: 'B' } }); put('notes/columns', 'en.md', 'x'); }, /"columns" is a reserved address/],
      ['json', (put) => put('', 'tags.json', '{ not json'), /tags\.json: not valid JSON/],
    ];
    for (const [name, change, expected] of cases) assert.match(problemsOf(site(`bad-${name}`, change)).join('\n'), expected, name);
  });
  test('the real content is valid', () => {
    const content = loadContent();
    assert.ok(content.notes.length > 0 && content.projects.length >= 3 && content.columns.length >= 2);
  });
});

describe('renderer', () => {
  const render = (source: string, lang: 'zh' | 'en' = 'en') => renderMarkdown(source, { lang });
  test('headings start below the page title and get addresses', async () => {
    const out = await render('Lead.\n\n## First part\n\n### Detail\n\n## First part\n');
    assert.deepEqual(out.toc, [{ id: 'first-part', text: 'First part', depth: 2 }, { id: 'detail', text: 'Detail', depth: 3 }, { id: 'first-part-1', text: 'First part', depth: 2 }]);
    assert.match(out.html, /<h2 id="first-part">First part<a class="anchor" href="#first-part"/);
  });
  test('maths is typeset at build time and a broken formula is reported', async () => {
    const out = await render('Inline $a^2 + b^2$ and\n\n$$\nT = \\frac{1}{f}\n$$\n');
    assert.ok(out.hasMath && out.html.includes('class="katex"') && out.html.includes('math-block'));
    assert.deepEqual(out.warnings, []);
    assert.equal((await render('$\\frac{1$')).warnings[0]?.code, 'math');
  });
  test('code is highlighted for both themes, with a title and a language label', async () => {
    const out = await render('```c title="sum.c"\nint sum(int a) { return a + 1; }\n```\n');
    assert.match(out.html, /<figure class="code"/);
    assert.match(out.html, /sum\.c/);
    assert.match(out.html, /--shiki-light:[^;"]+;--shiki-dark:/);
    assert.equal((await render('```nosuchlanguage\nx\n```\n')).warnings[0]?.code, 'code-language');
  });
  test('diagrams are left for the browser, callouts and tables get their structure', async () => {
    const out = await render('```mermaid\ngraph TD; A-->B;\n```\n\n> [!warning] Careful\n> Text.\n\n| | B |\n|---|---|\n| 1 | 2 |\n\n| C |\n|---|\n| 3 |\n');
    assert.ok(out.hasMermaid && /<figure class="diagram" data-mermaid/.test(out.html));
    assert.match(out.html, /<aside class="callout callout-warning"><p class="callout-title">Careful<\/p>/);
    assert.match(out.html, /role="region" aria-label="Table 1"[\s\S]+aria-label="Table 2"/);
    assert.match(out.html, /<thead>\s*<tr>\s*<td><\/td>\s*<th>B<\/th>/, 'an empty corner cell is not a heading');
  });
  test('images of the content become figures; images from elsewhere are reported', async () => {
    const out = await render('![A datapath](assets/datapath.svg "The datapath | Harris & Harris")\n');
    assert.deepEqual(out.assets, ['assets/datapath.svg']);
    assert.ok(!out.html.includes('<img'));
    const html = expandHtml(out.html, { asset: (token) => `[${token.file}|${token.alt}|${token.caption}|${token.credit}|${token.inline}]`, link: () => null });
    assert.equal(html.trim(), '[assets/datapath.svg|A datapath|The datapath|Harris &amp; Harris|false]');
    assert.equal((await render('![x](https://example.com/a.png "c")')).warnings[0]?.code, 'image-source');
    assert.equal((await render('![](assets/a.png "c")')).warnings[0]?.code, 'image-alt');
  });
  test('internal links are resolved later; a link to an unpublished page keeps its text', async () => {
    const out = await render('See [timing](article:digital-circuit-timing#setup) and [the CPU](project:cpu/usage), or [a site](https://example.com).\n');
    assert.deepEqual(out.links, ['article:digital-circuit-timing#setup', 'project:cpu/usage']);
    const html = expandHtml(out.html, { asset: () => '', link: (target) => (target.startsWith('article:') ? { href: '/en/notes/digital-circuit-timing/#setup', title: 'Timing' } : null) });
    assert.match(html, /<a href="\/en\/notes\/digital-circuit-timing\/#setup" title="Timing">timing<\/a>/);
    assert.match(html, /<span class="link-pending">the CPU<\/span>/);
    assert.match(html, /<a href="https:\/\/example\.com"[^>]*rel="noopener noreferrer"[^>]*>a site<\/a>/);
    assert.equal((await render('[x](../other.md)')).warnings[0]?.code, 'link-relative');
  });
  test('markup that could run code is removed', async () => {
    const out = await render('Text <script>alert(1)</script> <img src="x" onerror="alert(1)"> [x](javascript:alert(1)) <a href="https://example.com" onclick="x()">y</a>\n');
    assert.ok(!/<script|onerror|onclick|javascript:/i.test(out.html), out.html);
  });
  test('plain text for search keeps prose and code apart', () => {
    const plain = plainText('Intro with `code` and $x^2$.\n\n## Part\n\n```c\nint x;\n```\n\n![alt](assets/a.png "Caption | Credit")\n');
    assert.deepEqual(plain.headings, ['Part']);
    assert.ok(plain.text.includes('Intro with code') && plain.text.includes('Caption') && !plain.text.includes('int x'));
    assert.ok(plain.code.includes('int x;'));
    assert.equal(plain.images, 1);
    assert.equal(inlineHtml('A `b` **c** <d>'), 'A <code>b</code> <strong>c</strong> &lt;d&gt;');
  });
});

describe('pages and links', () => {
  test('addresses carry the language and end with a slash', () => {
    assert.equal(href('zh', paths.note('csapp-lec-12')), '/zh/notes/csapp-lec-12/');
    assert.equal(href('en', paths.page('cpu', 'usage')), '/en/projects/cpu/usage/');
    assert.ok(allPaths().every((p) => p.startsWith('/') && p.endsWith('/')));
    assert.equal(new Set(allPaths()).size, allPaths().length);
  });
  test('a note knows its place in its column', () => {
    const column = columnCards('en').find((c) => c.slug === 'ddca')!, third = getNote('en', column.notes[2]!.slug)!;
    assert.equal(third.index, 3); assert.equal(third.total, column.notes.length);
    assert.equal(third.prev?.slug, column.notes[1]!.slug); assert.equal(third.next?.slug, column.notes[3]!.slug);
    assert.equal(getNote('en', column.notes[0]!.slug)!.prev, null);
    assert.equal(getNote('en', 'no-such-note'), null);
    assert.equal(noteCards('zh').length, noteCards('en').length);
  });
  test('the first page of a project is the project address', () => {
    const overview = getProjectPage('en', 'qq-cli-bridge', undefined)!;
    assert.ok(overview.isOverview && overview.prev === null);
    assert.equal(overview.nav[0]!.href, '/en/projects/qq-cli-bridge/');
    assert.equal(overview.next!.href, `/en/projects/qq-cli-bridge/${overview.nav[1]!.slug}/`);
    assert.equal(getProjectPage('en', 'qq-cli-bridge', overview.nav[1]!.slug)!.prev!.href, '/en/projects/qq-cli-bridge/');
    assert.equal(getProjectPage('en', 'qq-cli-bridge', 'no-such-page'), null);
  });
  test('internal links lead to pages of the same language', () => {
    assert.deepEqual(resolveLink('zh', 'article:csapp-lec-12#x'), { href: '/zh/notes/csapp-lec-12/#x', title: noteCards('zh').find((n) => n.slug === 'csapp-lec-12')!.title });
    assert.equal((resolveLink('en', 'note:csapp-lec-12') as { href: string }).href, '/en/notes/csapp-lec-12/');
    assert.equal((resolveLink('en', 'column:csapp') as { href: string }).href, '/en/notes/columns/csapp/');
    assert.equal((resolveLink('en', 'project:qq-cli-bridge') as { href: string }).href, '/en/projects/qq-cli-bridge/');
    assert.equal((resolveLink('en', 'project:qq-cli-bridge/overview') as { href: string }).href, '/en/projects/qq-cli-bridge/');
    assert.equal((resolveLink('en', 'project:qq-cli-bridge/faq') as { href: string }).href, '/en/projects/qq-cli-bridge/faq/');
    assert.equal(resolveLink('en', 'article:no-such-note'), null);
    assert.equal(resolveLink('en', 'project:qq-cli-bridge/no-such-page'), null);
  });
  test('small helpers', () => {
    assert.equal(readingMinutes('字'.repeat(760)), 2);
    assert.equal(readingMinutes(''), 1);
    assert.equal(formatBytes(512), '512 B'); assert.equal(formatBytes(58_800_000), '56.1 MB');
  });
});

describe('search', () => {
  const doc = (href: string, title: string, text: string, more: Partial<SearchDoc> = {}): SearchDoc => ({ href, section: 'notes', label: 'Series', title, summary: '', headings: '', tags: '', text, code: '', ...more });
  const index = buildIndex([
    doc('/a/', '流水线冒险', '五级流水线的数据冒险通过转发解决。'),
    doc('/b/', 'Cache memories', 'A cache keeps recently used blocks. Pipelining is unrelated here.', { tags: 'cache locality' }),
    doc('/c/', 'Locating data', 'Nothing about the animal; only relocation and allocate.', { code: 'int cache_size = 64;' }),
    doc('/d/', 'Pipeline hazards', 'Forwarding and stalling solve data hazards in a pipeline.', { headings: 'Forwarding\nStalling' }),
  ]);
  const found = (query: string) => search(index, query).hits.map((hit) => hit.href);

  test('a query is split into words; Chinese runs stay together', () => {
    assert.deepEqual(parseQuery('  Cache-Miss 流水线 cache '), [{ text: 'cache', cjk: false }, { text: 'miss', cjk: false }, { text: '流水线', cjk: true }]);
    assert.deepEqual(parseQuery('!!! ...'), []);
  });
  test('Chinese matches anywhere, Latin at the start of a word', () => {
    assert.deepEqual(found('流水线'), ['/a/']);
    assert.deepEqual(found('水线'), ['/a/']);
    assert.deepEqual(found('pipelin'), ['/d/', '/b/']);
    assert.deepEqual(found('cat'), [], '"cat" is not found inside "locating" or "allocate"');
    assert.deepEqual(found('CACHE'), ['/b/', '/c/'], 'case does not matter; the title outranks code');
  });
  test('all words must match; when no page has them all, pages with some are shown', () => {
    assert.deepEqual(found('pipeline forwarding'), ['/d/']);
    assert.deepEqual(found('cache zebra'), ['/b/', '/c/']);
    assert.deepEqual(search(index, 'zebra'), { total: 0, hits: [] });
    assert.deepEqual(search(index, '   '), { total: 0, hits: [] });
  });
  test('results show where the match is', () => {
    const [hit] = search(index, '转发').hits;
    assert.deepEqual(hit!.excerpt.filter((part) => part.hit).map((part) => part.text), ['转发']);
    assert.deepEqual(search(index, 'cache').hits[1]!.excerpt.find((part) => part.hit)?.text, 'cache', 'a match in code is shown from the code');
    const long = excerpt(`${'x '.repeat(200)}needle ${'y '.repeat(200)}`, ['needle'], 60);
    assert.equal(long[0]!.text, '…'); assert.equal(long.at(-1)!.text, '…'); assert.ok(long.some((part) => part.hit));
  });
  test('the real index covers every note and project page in both languages', () => {
    for (const lang of ['zh', 'en'] as const) {
      const docs = searchDocs(lang), real = buildIndex(docs);
      assert.equal(docs.length, allPaths().length - 3 - columnCards(lang).length);
      assert.ok(docs.every((d) => d.href.startsWith(`/${lang}/`) && d.title && d.text.length > 200));
      assert.ok(search(real, 'setup time').total > 0);
      assert.ok(search(real, 'ROB').total > 0);
    }
  });
});
