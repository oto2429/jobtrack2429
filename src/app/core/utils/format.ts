import { CURRENCY_SYMBOLS, Currency } from '../models';

/** "₾3,500 - 4,500", "₾3,500+" or null when the job has no salary. */
export function formatSalary(min: number | null, max: number | null, currency: Currency): string | null {
  const symbol = CURRENCY_SYMBOLS[currency];
  const num = (n: number) => n.toLocaleString('en-US');
  if (min != null && max != null) return `${symbol}${num(min)} - ${num(max)}`;
  if (min != null) return `${symbol}${num(min)}+`;
  if (max != null) return `${symbol}${num(max)}`;
  return null;
}

/** Only allow in-app paths as a return target (blocks open redirects). */
export function safeReturnUrl(url: string | null | undefined): string {
  if (!url || !url.startsWith('/') || url.startsWith('//') || url.startsWith('/\\')) {
    return '/';
  }
  return url;
}

/** URL-friendly (and Georgian-friendly) slug for job links. It is cosmetic: the id decides the page. */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** "1-2", "3+", "up to 5" style text for the years range of a job (null when there is none). */
export function yearsRange(min: number | null, max: number | null): string | null {
  if (min != null && max != null) return min === max ? `${min}` : `${min}-${max}`;
  if (min != null) return `${min}+`;
  if (max != null) return `0-${max}`;
  return null;
}
