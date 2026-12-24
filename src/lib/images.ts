/**
 * Images of notes and projects. They live beside the text in `assets/` folders; the build resizes photographs and
 * screenshots to WebP in a few widths and gives every file an address with a content hash, so it can be cached.
 */
import { getImage } from 'astro:assets';
import type { ImageMetadata } from 'astro';

const files = import.meta.glob<ImageMetadata>('/content/**/assets/*.{png,jpg,jpeg,webp,gif,svg}', { eager: true, import: 'default' });

export interface ImageView {
  src: string; srcset: string; width: number; height: number; vector: boolean;
  /** The largest version, for the lightbox. */
  full: { src: string; width: number; height: number };
}
const WIDTHS = [480, 720, 1080, 1600];
const cache = new Map<string, Promise<ImageView>>();

export const hasImage = (key: string) => key in files;
/** `key` is the file's path from the project root, `/content/.../assets/name.png`. `max` is the largest width the layout shows. */
export function imageView(key: string, max = 1080): Promise<ImageView> | null {
  const meta = files[key];
  if (!meta) return null;
  const id = `${key}@${max}`;
  let view = cache.get(id);
  if (!view) { view = build(meta, max); cache.set(id, view); }
  return view;
}
async function build(meta: ImageMetadata, max: number): Promise<ImageView> {
  const ratio = meta.height / meta.width, size = (width: number) => ({ width, height: Math.round(width * ratio) });
  if (meta.format === 'svg' || meta.format === 'gif') {
    const full = { src: meta.src, width: meta.width, height: meta.height };
    return { ...full, srcset: '', vector: meta.format === 'svg', full };
  }
  const make = async (width: number) => ({ src: (await getImage({ src: meta, width, format: 'webp', quality: 84 })).src, ...size(width) });
  // Never enlarge: a small diagram keeps its own size.
  const widths = [...new Set([...WIDTHS.filter((w) => w < meta.width && w <= max), Math.min(meta.width, max)])].sort((a, b) => a - b);
  const variants = await Promise.all(widths.map(make)), best = variants[variants.length - 1]!;
  const full = meta.width > best.width ? await make(Math.min(meta.width, 2400)) : best;
  return { ...best, srcset: variants.length > 1 ? variants.map((v) => `${v.src} ${v.width}w`).join(', ') : '', vector: false, full };
}
