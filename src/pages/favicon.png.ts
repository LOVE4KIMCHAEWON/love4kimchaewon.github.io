/** The icon of the browser tab: the portrait from the header, cut the same way, with the same slightly rounded corners. */
import type { APIRoute } from 'astro';
import sharp from 'sharp';
import { AVATAR_CUT, brandFile } from '../lib/brand.ts';

const SIZE = 96;
export const GET: APIRoute = async () => {
  const image = sharp(brandFile('avatar')).rotate(), { width = 1, height = 1 } = await image.metadata();
  const side = Math.min(Math.round(width / AVATAR_CUT.zoom), height), left = Math.min(Math.round(width * AVATAR_CUT.left / AVATAR_CUT.zoom), width - side);
  const top = Math.min(Math.round(width * AVATAR_CUT.top / AVATAR_CUT.zoom), height - side);
  const corners = Buffer.from(`<svg width="${SIZE}" height="${SIZE}"><rect width="${SIZE}" height="${SIZE}" rx="${SIZE * .14}"/></svg>`);
  const png = await image.extract({ left, top, width: side, height: side }).resize(SIZE, SIZE).composite([{ input: corners, blend: 'dest-in' }]).png().toBuffer();
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
