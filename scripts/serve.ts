/**
 * A plain static file server, as dumb as the one the site is published on: it maps an address to a file and knows
 * nothing about the site. The browser tests use it to show that the built `dist` folder works on its own.
 *
 *   node scripts/serve.ts [port]        serves dist at BASE_PATH (default /)
 */
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.gif': 'image/gif', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf',
};

/** Serves `dir` under the address prefix `base`. Unknown addresses get `404.html` with status 404, as GitHub Pages does. */
export function serve(dir: string, base = '/', port = 0): Promise<{ server: Server; origin: string; url: string }> {
  const prefix = `/${base.replace(/^\/+|\/+$/g, '')}`.replace(/^\/$/, '');
  const server = createServer((request, response) => {
    const pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
    const send = (file: string, status: number) => { response.writeHead(status, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream' }); createReadStream(file).pipe(response); };
    const missing = () => { const page = path.join(dir, '404.html'); if (existsSync(page)) send(page, 404); else { response.writeHead(404); response.end('Not found'); } };
    if (prefix && pathname !== prefix && !pathname.startsWith(`${prefix}/`)) return missing();
    const inside = pathname.slice(prefix.length) || '/', file = path.join(dir, inside);
    if (!file.startsWith(dir)) return missing();
    if (existsSync(file) && statSync(file).isDirectory()) {
      // A folder is opened through its address with a slash at the end, like every link of the site.
      if (!inside.endsWith('/')) { response.writeHead(301, { Location: `${pathname}/` }); return response.end(); }
      const index = path.join(file, 'index.html');
      return existsSync(index) ? send(index, 200) : missing();
    }
    return existsSync(file) ? send(file, 200) : missing();
  });
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => {
    const address = server.address(), origin = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : port}`;
    resolve({ server, origin, url: `${origin}${prefix}/` });
  }));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { url } = await serve(path.resolve('dist'), process.env.BASE_PATH ?? '/', Number(process.argv[2]) || 3001);
  console.log(`Serving dist at ${url}`);
}
