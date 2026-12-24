/** The first frame of every animated picture in `src/assets/brand/`, shown instead of it to readers who asked for less motion. */
import type { APIRoute } from 'astro';
import sharp from 'sharp';
import { brandFile, movingParts, type Part } from '../../lib/brand.ts';

export const getStaticPaths = () => movingParts().map((part) => ({ params: { part } }));
export const GET: APIRoute = async ({ params }) => {
  const still = await sharp(brandFile(params.part as Part), { pages: 1 }).webp({ quality: 86 }).toBuffer();
  return new Response(new Uint8Array(still), { headers: { 'Content-Type': 'image/webp' } });
};
