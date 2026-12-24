/** Markdown of a note or project page as finished HTML: images resized and addressed, internal links resolved. */
import { imageView, type ImageView } from './images.ts';
import type { Lang } from './lang.ts';
import { expandHtml, renderMarkdown, type FigureToken, type Rendered } from './markdown.ts';
import { imageKey, resolveLink } from './views.ts';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

function figure(token: FigureToken, view: ImageView | undefined, lang: Lang, eager: boolean): string {
  // Only the dev server gets here, a build stops. It names the file, so a fault cannot be taken for a description.
  if (!view) return `<strong class="missing missing-image" role="alert">${lang === 'zh' ? '图片未能显示：' : 'Image not shown: '}${esc(token.file)}</strong>`;
  const load = eager ? 'fetchpriority="high"' : 'loading="lazy"';
  const img = `<img src="${view.src}"${view.srcset ? ` srcset="${view.srcset}" sizes="(min-width: 48rem) 46rem, calc(100vw - 2.5rem)"` : ''} width="${view.width}" height="${view.height}" alt="${esc(token.alt)}" ${load} decoding="async">`;
  if (token.inline) return img.replace('<img', '<img class="inline-image"');
  const caption = token.caption || token.credit ? `<figcaption>${token.caption}${token.credit ? `<span class="credit">${token.credit}</span>` : ''}</figcaption>` : '';
  // Small figures keep their natural size instead of being blown up to the text width.
  return `<figure class="figure${view.vector ? ' vector' : ''}" style="--natural:${view.width}px"><a class="zoom" href="${view.full.src}" data-width="${view.full.width}" data-height="${view.full.height}">${img}</a>${caption}</figure>`;
}

export interface ProseOptions {
  lang: Lang;
  /** Folder of the note or project; image paths in the text are relative to it. */
  dir: string;
  /** Load the first figure at once: it is likely to be visible when the page opens. */
  eagerFirst?: boolean;
}
/**
 * A problem in the text (a missing image, a link to a page that does not exist, maths that does not parse) stops a
 * production build, so a broken page cannot be published. While writing, the dev server shows the page and logs it.
 */
export async function prose(source: string, options: ProseOptions): Promise<Rendered> {
  const { lang, dir } = options, out = await renderMarkdown(source, { lang });
  const problems = out.warnings.map((w) => `${w.code}: ${w.detail}`), views = new Map<string, ImageView>();
  await Promise.all(out.assets.map(async (file) => {
    const view = await imageView(imageKey(dir, file));
    if (view) views.set(file, view); else problems.push(`image not found: ${file}`);
  }));
  let index = 0;
  const html = expandHtml(out.html, {
    asset: (token) => figure(token, views.get(token.file), lang, !!options.eagerFirst && index++ === 0),
    link: (target) => {
      const found = resolveLink(lang, target);
      if (found === null) problems.push(`link to a page that does not exist: ${target}`);
      return found && found !== 'draft' ? found : null;
    },
  });
  if (problems.length) {
    const message = `${dir} (${lang}):\n${problems.map((p) => `  - ${p}`).join('\n')}`;
    if (import.meta.env.PROD) throw new Error(message);
    console.warn(`[content] ${message}`);
  }
  return { ...out, html };
}
