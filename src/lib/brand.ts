/**
 * The four pictures that give the site its face. Each is one file in `src/assets/brand/`, named after its part:
 *
 *   avatar      the portrait in the header, also the icon of the browser tab
 *   hero        the picture beside the name on the home page
 *   not-found   the picture on the page for unknown addresses
 *   approved    the picture in the notification behind the heart in the footer
 *
 * To change one, replace the file. Any of gif, png, jpg, jpeg, webp and avif will do; the extension may differ
 * from the old one. A GIF also gets a still of its first frame, for readers who asked their system for less motion.
 */
import type { ImageMetadata } from 'astro';
import path from 'node:path';
import { readdirSync } from 'node:fs';
import { fileHref } from './routes.ts';

export type Part = 'avatar' | 'hero' | 'not-found' | 'approved';
export interface BrandImage { src: string; width: number; height: number; meta: ImageMetadata; still: string | null }

const files = import.meta.glob<ImageMetadata>('/src/assets/brand/*.{gif,png,jpg,jpeg,webp,avif}', { eager: true, import: 'default' });
const DIR = 'src/assets/brand';

export function brandImage(part: Part): BrandImage {
  const key = Object.keys(files).find((file) => path.posix.basename(file).replace(/\.\w+$/, '') === part);
  if (!key) throw new Error(`${DIR}/ has no picture named "${part}"`);
  const meta = files[key]!;
  return { src: meta.src, width: meta.width, height: meta.height, meta, still: meta.format === 'gif' ? fileHref(`/brand/${part}.webp`) : null };
}
/** The file on disk, for the pages that make the still and the tab icon. */
export function brandFile(part: Part): string {
  const name = readdirSync(path.resolve(DIR)).find((file) => file.replace(/\.\w+$/, '') === part);
  if (!name) throw new Error(`${DIR}/ has no picture named "${part}"`);
  return path.resolve(DIR, name);
}
export const movingParts = (): Part[] => (['hero', 'not-found', 'approved'] as const).filter((part) => brandImage(part).still);

/**
 * The portrait is taller than wide and the header shows a square, so the same cut is used everywhere: a little
 * closer than the full width, from just below the top. Hair, face, hand and collar stay in the picture.
 */
export const AVATAR_CUT = { zoom: 1.32, left: .16, top: .04 };
