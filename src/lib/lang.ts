export const LANGS = ['zh', 'en'] as const;
export type Lang = (typeof LANGS)[number];
/** Text that may exist in one or both languages. */
export type Localized = { zh?: string | undefined; en?: string | undefined };

export const isLang = (v: unknown): v is Lang => v === 'zh' || v === 'en';
export const otherLang = (l: Lang): Lang => (l === 'zh' ? 'en' : 'zh');
export const htmlLang = (l: Lang) => (l === 'zh' ? 'zh-CN' : 'en');

/** The text for a language, falling back to the other language. `lang` tells which one was used. */
export function pick(value: Localized | null | undefined, lang: Lang): { text: string; lang: Lang } {
  const own = value?.[lang]?.trim();
  if (own) return { text: own, lang };
  const other = value?.[otherLang(lang)]?.trim();
  return other ? { text: other, lang: otherLang(lang) } : { text: '', lang };
}
export const t = (value: Localized | null | undefined, lang: Lang) => pick(value, lang).text;
