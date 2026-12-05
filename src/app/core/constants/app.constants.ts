export const SUPPORTED_LANGS = ['ka', 'en'] as const;
export type Lang = (typeof SUPPORTED_LANGS)[number];
export const DEFAULT_LANG: Lang = 'ka';

export const STORAGE_KEYS = {
  theme: 'jobtrack.theme',
  lang: 'jobtrack.lang',
  session: 'jobtrack.session',
  pendingEmail: 'jobtrack.pendingEmail',
} as const;

export const PAGE_SIZES = [10, 20, 50] as const;
export const DEFAULT_PAGE_SIZE = 10;

export const CITY_SUGGESTIONS = ['Tbilisi', 'Batumi', 'Kutaisi', 'Poti', 'Rustavi'] as const;

/** Same rule as the backend (phone is optional on the profile). */
export const PHONE_PATTERN = /^\+?[0-9\s\-()]{7,20}$/;

export const CV_ALLOWED_EXTENSIONS = ['.pdf', '.doc', '.docx'] as const;
export const CV_MAX_SIZE_BYTES = 5 * 1024 * 1024;
