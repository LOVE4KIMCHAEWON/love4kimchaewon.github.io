/**
 * Checks the built site in `dist` the way a visitor's browser would meet it: every link, image, script and style
 * sheet of every page must lead to a file that exists, every `#heading` must exist on the page it points at, and
 * nothing may leave the folder the site is published in.
 *
 *   node scripts/check-dist.ts          (reads BASE_PATH, like the build)
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const dist = path.resolve('dist'), base = `/${(process.env.BASE_PATH ?? '/').replace(/^\/+|\/+$/g, '')}`.replace(/^\/$/, '');
if (!existsSync(path.join(dist, 'index.html'))) { console.error('dist/index.html does not exist. Run `npm run build` first.'); process.exit(1); }

const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const all = files(dist), pages = all.filter((f) => f.endsWith('.html'));
const decode = (s: string) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const idsOf = new Map<string, Set<string>>();
function ids(file: string): Set<string> {
  let found = idsOf.get(file);
  if (!found) { found = new Set([...readFileSync(file, 'utf8').matchAll(/\sid="([^"]+)"/g)].map((m) => decode(m[1]!))); idsOf.set(file, found); }
  return found;
}
/** The file an address of this site leads to, or null. */
function target(pathname: string): string | null {
  if (base && pathname !== base && !pathname.startsWith(`${base}/`)) return null;
  const file = path.join(dist, decodeURIComponent(pathname.slice(base.length)));
  if (!file.startsWith(dist) || !existsSync(file)) return null;
  if (!statSync(file).isDirectory()) return file;
  // Folders are addressed with a slash at the end; without it the host would have to redirect.
  return pathname.endsWith('/') && existsSync(path.join(file, 'index.html')) ? path.join(file, 'index.html') : null;
}

const problems: string[] = [];
let links = 0;
for (const page of pages) {
  const html = readFileSync(page, 'utf8'), name = path.relative(dist, page).split(path.sep).join('/');
  const address = `${base}/${name.replace(/index\.html$/, '')}`;
  const refs: string[] = [];
  for (const m of html.matchAll(/\s(?:href|src|poster|data-index)="([^"]*)"/g)) refs.push(decode(m[1]!));
  for (const m of html.matchAll(/\ssrcset="([^"]*)"/g)) for (const part of decode(m[1]!).split(',')) refs.push(part.trim().split(/\s+/)[0]!);
  for (const m of html.matchAll(/url=([^"\s>]+)/g)) if (/http-equiv="refresh"/.test(html)) refs.push(decode(m[1]!));
  for (const ref of refs) {
    if (!ref || /^(?:https?:|mailto:|data:|#$)/.test(ref)) continue;
    links++;
    const url = new URL(ref, `http://site${address}`);
    if (url.origin !== 'http://site') { problems.push(`${name}: unexpected address ${ref}`); continue; }
    const file = target(url.pathname);
    if (!file) { problems.push(`${name}: ${ref} leads nowhere`); continue; }
    if (url.hash.length > 1 && file.endsWith('.html') && !ids(file).has(decodeURIComponent(url.hash.slice(1)))) problems.push(`${name}: ${ref} points at a heading that does not exist`);
  }
  if (/href="(?:article|note|column|project):/.test(html)) problems.push(`${name}: an internal link was not resolved`);
  if (/<!--wb:/.test(html)) problems.push(`${name}: a figure or link placeholder was left in the page`);
}

// Nothing that belongs to the removed server-side product may be published.
const forbidden = all.filter((f) => /\.(?:db|sqlite|env|map|md)$/i.test(f) || /(?:^|[\\/])\.(?!well-known)/.test(path.relative(dist, f)));
for (const f of forbidden) problems.push(`${path.relative(dist, f)}: this file must not be published`);

const size = all.reduce((n, f) => n + statSync(f).size, 0);
if (problems.length) { console.error(`dist has ${problems.length} problem(s):\n${[...new Set(problems)].map((p) => `  - ${p}`).join('\n')}`); process.exit(1); }
console.log(`dist is sound: ${pages.length} pages, ${links} internal references, ${all.length} files, ${(size / 1048576).toFixed(1)} MB, base "${base || '/'}".`);
