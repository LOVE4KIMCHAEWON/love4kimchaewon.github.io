import { defineConfig } from 'astro/config';
import type { AstroIntegration } from 'astro';
import { readFileSync, readdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/**
 * The site is fully static. Where it is published is decided at build time by two variables, so the same source
 * works as a user site (https://name.github.io/), a project site (https://name.github.io/repo/) or on a custom domain:
 *
 *   SITE_URL   origin of the published site, for canonical links, the sitemap and feeds
 *   BASE_PATH  path the site is served under, "/" by default
 *
 * The GitHub Pages workflow sets both from the repository's Pages settings.
 */
const site = process.env.SITE_URL || undefined;
const base = process.env.BASE_PATH || '/';

/**
 * Content is read from disk, not imported, so the dev server is told to reload when a content file changes.
 * The server also lists the pages and the pictures once (`getStaticPaths`, `src/lib/images.ts`) and keeps the lists.
 * Without the reset below, a note or picture added while it runs stays unknown until a restart.
 */
const contentReload: AstroIntegration = {
  name: 'content-reload',
  hooks: {
    'astro:server:setup': ({ server }) => {
      server.watcher.add('content');
      server.watcher.on('all', (_event, file) => {
        if (/[\\/]content[\\/].*\.(?:md|json)$/.test(file)) server.ws.send({ type: 'full-reload' });
      });
      let timer: NodeJS.Timeout | undefined;
      const filesChanged = (file: string) => {
        if (!/(?:^|[\\/])content[\\/]/.test(file)) return;
        clearTimeout(timer);
        timer = setTimeout(() => {
          for (const environment of Object.values(server.environments)) {
            environment.moduleGraph.invalidateAll();
            environment.hot.send('astro:content-changed', {});
            environment.hot.send({ type: 'full-reload' });
          }
        }, 150);
      };
      server.watcher.on('add', filesChanged).on('unlink', filesChanged);
    },
  },
};

/** The build emits every SVG in `content/`, also those of drafts. A diagram that no page shows is not published. */
const dropUnusedDiagrams: AstroIntegration = {
  name: 'drop-unused-diagrams',
  hooks: {
    'astro:build:done': ({ dir }) => {
      const root = fileURLToPath(dir), files = readdirSync(root, { recursive: true, encoding: 'utf8' });
      const pages = files.filter((f) => /\.(?:html|css|js|json|xml)$/.test(f)).map((f) => readFileSync(root + f, 'utf8')).join('\n');
      for (const f of files) if (/^_assets[\\/].*\.svg$/.test(f) && !pages.includes(f.slice('_assets/'.length))) rmSync(root + f);
    },
  },
};

export default defineConfig({
  ...(site ? { site } : {}),
  base,
  output: 'static',
  trailingSlash: 'always',
  compressHTML: true,
  devToolbar: { enabled: false },
  // Astro's usual port, 4321, lies in a range that Windows often reserves for Hyper-V and WSL.
  server: { port: 3000 },
  build: { format: 'directory', assets: '_assets' },
  integrations: [contentReload, dropUnusedDiagrams],
  vite: { build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 1200 } },
});
