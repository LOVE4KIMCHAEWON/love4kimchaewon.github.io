# Writing content

Everything the site shows lives in this folder as Markdown and JSON files. To publish a change, edit the files,
run `npm run verify`, commit, and push. There is no database and no editor on the website.

## Folder layout

```
content/
  site.json                      name, author, GitHub address, homepage text
  tags.json                      names of tags in both languages
  notes/
    <column>/                    a column: a series of notes read in order
      column.json
      <NN>-<slug>/               one note
        meta.json
        zh.md  en.md
        assets/                  images of this note
    <slug>/                      a note that belongs to no column
  projects/
    <slug>/
      project.json               project facts and the ordered list of its pages
      pages/<page>/zh.md  en.md
      assets/                    images of the project
```

The folder of a column is its address: `notes/ddca/` becomes `/notes/columns/ddca/`. The number in front of a note's
folder only keeps the folders sorted; the address and the order come from `meta.json`.

A note or page may exist in one language only. Readers of the other language are then shown the text that exists,
with a line that says so. `npm run check:content` lists every such case.

## Adding a note

1. Create `content/notes/<column>/<NN>-<slug>/` with `meta.json` and `zh.md` and/or `en.md`.
2. Put its images in `assets/` and list them under `figures`.
3. Run `npm run dev` to read it in the browser. The page reloads when a file is saved.
4. Run `npm run verify` before committing.

```json
{
  "slug": "ddca-lec-12",
  "order": 7,
  "date": "2026-12-24",
  "title": { "zh": "…", "en": "…" },
  "abstract": { "zh": "…", "en": "…" },
  "tags": ["pipeline", "hazards"],
  "related": ["ddca-lec-11"],
  "relatedProjects": ["five-stage-mips-processor"],
  "figures": [
    { "file": "assets/forwarding-paths.png", "origin": "harris-harris" }
  ]
}
```

| Field | Meaning |
| --- | --- |
| `slug` | The address: `/notes/<slug>/`. Lowercase letters, digits and hyphens. Unique among all notes. |
| `order` | Position within the column. Unique within the column. |
| `date` | Day of publication, `YYYY-MM-DD`. |
| `updated` | Optional. Day of the last substantial change. |
| `draft` | Optional. `true` keeps the note out of the published site; `npm run dev` still shows it, marked as a draft. |
| `title`, `abstract` | Text in `zh`, `en` or both. The abstract is optional. Inline code, `**bold**` and `$maths$` work in an abstract. |
| `tags` | Keys of `content/tags.json`. A new tag needs a name there first. |
| `related`, `relatedProjects` | Slugs of notes and projects shown at the end of the note. |
| `figures` | Every file in `assets/`, with its `origin` (see Figures). |

A new column is a new folder with a `column.json`:

```json
{
  "order": 3,
  "title": { "zh": "…", "en": "…" },
  "description": { "zh": "…", "en": "…" },
  "intro": { "zh": "…", "en": "…" }
}
```

## Adding a project

```json
{
  "slug": "five-stage-mips-processor",
  "order": 1,
  "title": { "zh": "…", "en": "…" },
  "description": { "zh": "…", "en": "…" },
  "category": { "zh": "…", "en": "…" },
  "stack": ["SystemVerilog"],
  "github": "https://github.com/…",
  "release": null,
  "cover": "assets/datapath.svg",
  "coverAlt": { "zh": "…", "en": "…" },
  "pages": [
    { "slug": "overview", "title": { "zh": "项目介绍", "en": "Overview" }, "summary": { "zh": "…", "en": "…" } }
  ],
  "figures": [{ "file": "assets/datapath.svg", "origin": "repository" }]
}
```

- `pages` lists the documentation in reading order. The first page is the overview and is shown at the project's
  own address, `/projects/<slug>/`; every other page is at `/projects/<slug>/<page>/`. Each page needs a folder
  `pages/<page>/` with `zh.md` and/or `en.md`.
- `release` is `null`, or `{ "version", "date", "page", "asset": { "name", "url", "size", "sha256" } }`. With an
  `asset`, the overview shows a download button; without one, a link to the release page.
- `draft: true` keeps the whole project out of the published site.

## Markdown

- GitHub Flavored Markdown. The site shows the title, so **never write a first-level heading**. Start at `##`.
- An introduction before the first heading is optional.
- Inline maths `$t_{pd}$`; display maths in `$$` fences on their own lines. KaTeX syntax. Wrap words inside
  formulas in `\text{}`. Prefer `aligned` inside `$$`.
- Code fences always name a language: `systemverilog`, `verilog`, `mipsasm`, `asm`, `c`, `cpp`, `bash`,
  `powershell`, `json`, `yaml`, `python`, `text`, and any other language Shiki knows. An optional title:
  ` ```systemverilog title="rtl/hazard.sv" `.
- Callouts use Obsidian syntax. Kinds: `note`, `tip`, `important`, `warning`, `example`, `editor`.

  ```markdown
  > [!warning] Title
  > Text.
  ```

- Mermaid code fences are drawn as diagrams in the browser.
- Tables are real Markdown tables, never screenshots of tables.
- No raw HTML.

### Figures

An image alone in its paragraph becomes a figure. The text in quotes is the caption; text after ` | ` is the credit.

```markdown
![Alt text that describes what the figure shows](assets/forwarding-paths.png "Two forwarding paths into EX | Source: Harris & Harris, Figure 7.50")
```

- Image paths are always `assets/<name>`: the `assets/` folder of the note, or of the project for a project page.
- File names are lowercase ASCII with hyphens. PNG, JPEG, WebP, GIF and SVG are accepted. The build makes resized
  WebP versions of photographs and screenshots; keep the original in the repository.
- Every image needs alternative text. A caption is optional; `" | Credit"` shows a credit without a caption.
- `origin` says where a figure comes from: `own` (drawn by the author), `redrawn` (a new diagram drawn for this
  site), `repository` (from the project's repository), or third-party material: `eth-ddca`, `harris-harris`,
  `patterson-hennessy`, `cmu-15213`. A third-party figure must have a credit. To add another
  source, add its name to `FIGURE_ORIGINS` in `src/lib/content.ts`.

### Links

Links between pages name their target and are turned into addresses of the reader's language by the build:

```markdown
[data hazards](article:ddca-lec-12)
[forwarding](article:ddca-lec-12#forwarding)
[the DDCA column](column:ddca)
[the processor](project:five-stage-mips-processor)
[hazard handling](project:five-stage-mips-processor/hazard-handling)
```

The part after `#` is the heading's address, which is shown when the `#` beside a heading is clicked. A link to a
page that does not exist stops the build. A link to a draft is shown as plain text until the draft is published.

## Checks

`npm run check:content` renders every page and reports, with the file name:

- structure that differs between the two languages of a page: headings, figures, tables, callouts, code blocks;
- images without alternative text, images that are not listed, listed images that are never used,
  third-party figures without a credit;
- formulas that do not parse, code fences without a language, raw HTML;
- links to notes, projects or headings that do not exist;
- absolute local paths, e-mail addresses and strings that look like credentials.

## Quality rules

1. Preserve the technical substance of the sources: equations, code, worked examples, numbers, caveats.
2. Do not invent claims, features, benchmarks or results. If a source is silent, say so or leave it out.
3. Credit third-party figures in the caption. Course material is never presented as original research.
4. Notes are the owner's own text: one original file is one note, with its title, headings and order kept as written.
   `zh.md` is the original and is not rewritten, expanded or summarised. `en.md` is a faithful translation of it, line for line:
   same headings, paragraph order, equations, code and figures, nothing added or corrected. When `zh.md` changes, change `en.md` too.
   If the file name is only a lecture number, `title` adds a short topic after it (`LEC 04 有限状态机`); the text itself does not
   change. Rules 1 and 2 are about project documentation.
5. The Chinese and English versions of a project page carry the same information, structure and figures. Each reads as if written
   in that language. Identifiers, commands and signal names are never translated.
6. The repository is public. Never include credentials, private paths or personal data.
