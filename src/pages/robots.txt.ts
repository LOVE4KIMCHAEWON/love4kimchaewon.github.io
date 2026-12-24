import type { APIRoute } from 'astro';
import { fileHref } from '../lib/routes.ts';

export const GET: APIRoute = ({ site }) => new Response(`User-agent: *\nAllow: /\n${site ? `Sitemap: ${new URL(fileHref('/sitemap.xml'), site).href}\n` : ''}`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });