# Personal website

A static, bilingual (中文 / English) website with three parts:

- **Home**: an introduction with entrances to the two sections.
- **Projects**: each project with its own set of documentation pages.
- **Notes**: technical notes organised into columns (series read in order), with tags and search.

The site is plain files. Content is Markdown and JSON in [`content/`](content/), managed with Git. The build turns
it into a folder of HTML, CSS, JavaScript and images that GitHub Pages serves as it is. There is no server, no
database, no accounts and no admin interface.

## Requirements

- Node.js 24.12 or newer
- For `npm run test:browser` only: Google Chrome or Microsoft Edge

## Commands

| Command | What it does |
| --- | --- |
| `npm install` | Installs the dependencies. |
| `npm run dev` | Local site at <http://localhost:3000/>. Reloads when content or code changes. Shows drafts. |
| `npm run build` | Builds the site into `dist/`. |
| `npm run preview` | Serves `dist/` locally to look at the built site. |
| `npm run verify` | Everything the deployment runs: type check, content check, unit tests, build, link check of `dist/`. |
| `npm run check:content` | Checks the content only. See [`content/AUTHORING.md`](content/AUTHORING.md). |
| `npm run test:browser` | Opens the built site in a real browser: layout on phone, tablet and desktop, light and dark, accessibility (axe), search, filters, figures. Screenshots go to `test-results/`. |

## Writing

[`content/AUTHORING.md`](content/AUTHORING.md) describes the folder layout, the metadata files and the Markdown
that is supported. In short: add or edit files under `content/`, run `npm run verify`, commit and push.

## Publishing to GitHub Pages

The workflow in [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) builds and publishes the site on
every push to `main`.

One-time setup:

1. Push this repository to GitHub.
2. In the repository, open **Settings > Pages** and set **Source** to **GitHub Actions**.
3. Push to `main`, or run the workflow by hand from the **Actions** tab.

The workflow asks GitHub where the site will live and builds for that address, so the same code works at
`https://<user>.github.io/` (repository named `<user>.github.io`), at `https://<user>.github.io/<repository>/`
and on a custom domain. Nothing in the code names the repository.

To build for a particular address by hand, set two variables:

```powershell
$env:SITE_URL = 'https://example.github.io'; $env:BASE_PATH = '/personal-website/'
npm run build
npm run check:dist
npm run test:browser
```

`SITE_URL` is used for canonical addresses, the sitemap and the feed. `BASE_PATH` is the folder the site is
served from. Without them the site is built for the root of any host.

On a free GitHub plan, Pages needs a public repository, so everything committed here is public, including the
Markdown sources and the original images.

## How it is built

```
content/                 everything the site shows (see content/AUTHORING.md)
src/
  assets/brand/          the site's own pictures, one file per place (see below)
  assets/fonts/          the figure 4 of the home page title
  lib/content.ts         reads and validates content/
  lib/views.ts           what each page shows, per language; resolves links between pages
  lib/markdown.ts        the Markdown renderer: GFM, KaTeX, Shiki, callouts, figures, sanitizing
  lib/prose.ts           renderer + images + links for one page
  lib/images.ts          resized WebP versions of content images
  lib/search.ts          search over a static index; runs in the browser
  layouts/Base.astro     page frame: header, footer, metadata
  components/            cards, lists, table of contents, search dialog
  pages/                 one file per kind of page; [lang] is zh or en
  client/                the site's JavaScript: search, theme, filters, figure viewer, diagrams
  styles/                tokens (colours, fonts), base, site, prose
scripts/                 content check, link check of dist, a plain static server for tests
tests/                   unit tests and browser checks
```

- **Framework**: [Astro](https://astro.build/) with static output. Pages are rendered once, at build time.
- **Languages**: every page exists at `/zh/…` and `/en/…`. The root address sends a reader to the language they
  used last, or else to the language of their browser.
- **Search**: the build writes one index file per language (`/zh/search.json`, `/en/search.json`). The browser
  loads it when search is first opened. Chinese is matched as written, English by the start of words.
- **Maths and code** are rendered at build time (KaTeX, Shiki). Mermaid diagrams are drawn in the browser.
- **Without JavaScript** every page can still be read and navigated; search, the theme switch and the note
  filter are hidden.
- **Drafts**: `"draft": true` in a note's `meta.json` or a project's `project.json` keeps it out of the build.
- **Pictures of the site itself** are in `src/assets/brand/`, named after the place they appear in: `avatar`
  (header and favicon), `hero` (home page), `not-found` (the page for unknown addresses) and `approved` (the
  notification behind the heart in the footer). To change one, replace the file; `.gif`, `.jpg`, `.jpeg`, `.png`,
  `.webp` and `.avif` are accepted, and a picture keeps its own proportions. A GIF also gets a still first frame at build
  time, shown to readers who ask for less motion.
- **Fonts**: Archivo and JetBrains Mono. The home page title, the name in the header and the large 404 take their
  figure 4 from `src/assets/fonts/title-four*.woff2`, one-glyph files derived from Geologica (SIL Open Font License,
  beside them), one for each weight and stretch.
