/** The search index of one language: a static file that the page loads when search is first opened. */
import type { APIRoute } from 'astro';
import { LANGS } from '../../lib/lang.ts';
import { langOf } from '../../lib/ui.ts';
import { searchDocs } from '../../lib/views.ts';

export const getStaticPaths = () => LANGS.map((lang) => ({ params: { lang } }));
export const GET: APIRoute = ({ params }) => new Response(JSON.stringify(searchDocs(langOf(params))), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });