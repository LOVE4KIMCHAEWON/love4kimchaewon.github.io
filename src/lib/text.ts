export function readingMinutes(text: string, figures = 0): number {
  const cjk = (text.match(/[\u3400-\u9fff]/g) ?? []).length;
  const words = (text.match(/[A-Za-z][A-Za-z'’-]*/g) ?? []).length;
  return Math.max(1, Math.round(cjk / 380 + words / 220 + figures * 0.15));
}
export const collapse = (s: string) => s.replace(/\s+/g, ' ').trim();

/** Only these schemes may appear in links that visitors can click. */
export function safeExternalUrl(value: string | null | undefined): string | null {
  try { const u = new URL((value ?? '').trim()); return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null; } catch { return null; }
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let v = n / 1024, i = 0;
  while (v >= 1000 && i < units.length - 1) { v /= 1024; i++; }
  return `${v >= 100 ? Math.round(v) : v.toFixed(1)} ${units[i]}`;
}
