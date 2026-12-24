import { isLang, type Lang } from './lang.ts';

export const l = (lang: Lang, zh: string, en: string) => (lang === 'zh' ? zh : en);
/** The language of the page being built, from its address: `/zh/...` or `/en/...`. */
export const langOf = (params: Record<string, string | undefined>): Lang => (isLang(params.lang) ? params.lang : 'zh');

const ZH_DATE = { year: 'numeric', month: 'long', day: 'numeric' } as const, EN_DATE = { year: 'numeric', month: 'short', day: 'numeric' } as const;
/** Content dates are calendar days without a time zone, so they are formatted as the day they name. */
export const dateLabel = (at: number, lang: Lang) => new Intl.DateTimeFormat(lang === 'zh' ? 'zh-CN' : 'en-GB', { timeZone: 'UTC', ...(lang === 'zh' ? ZH_DATE : EN_DATE) }).format(at);
export const isoDay = (at: number) => new Date(at).toISOString().slice(0, 10);
/** “18 notes”, “1 note”, “18 篇笔记”. */
export const counted = (n: number, lang: Lang, zh: string, one: string, many = one + 's') => (lang === 'zh' ? `${n} ${zh}` : `${n} ${n === 1 ? one : many}`);
