// Enum values exactly as the API sends them (strings).
// Each list is also used to fill <select> elements and to build translation keys
// (enums.jobType.FullTime, enums.category.ITSoftware, ...).

export const JOB_TYPES = ['FullTime', 'PartTime', 'Contract', 'Internship'] as const;
export type JobType = (typeof JOB_TYPES)[number];

export const WORK_MODES = ['OnSite', 'Remote', 'Hybrid'] as const;
export type WorkMode = (typeof WORK_MODES)[number];

export const EXPERIENCE_LEVELS = ['Entry', 'Intermediate', 'Expert'] as const;
export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];

export const JOB_STATUSES = ['Draft', 'Active', 'Closed'] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

/** The only statuses a job can be saved with from the form. */
export const EDITABLE_JOB_STATUSES = ['Active', 'Draft'] as const;
export type EditableJobStatus = (typeof EDITABLE_JOB_STATUSES)[number];

export const JOB_CATEGORIES = [
  'ITSoftware',
  'Design',
  'Marketing',
  'Finance',
  'Sales',
  'CustomerSupport',
  'HumanResources',
  'Education',
  'Healthcare',
  'Engineering',
  'Logistics',
  'Hospitality',
] as const;
export type JobCategory = (typeof JOB_CATEGORIES)[number];

export const CURRENCIES = ['USD', 'GEL', 'EUR'] as const;
export type Currency = (typeof CURRENCIES)[number];
export const CURRENCY_SYMBOLS: Readonly<Record<Currency, string>> = {
  USD: '$',
  GEL: '₾',
  EUR: '€',
};

export const USER_ROLES = ['User', 'Admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const SORT_OPTIONS = ['newest', 'salary', 'applicants'] as const;
export type SortBy = (typeof SORT_OPTIONS)[number];
