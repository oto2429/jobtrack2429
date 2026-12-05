import { ParamMap, Params } from '@angular/router';
import { DEFAULT_PAGE_SIZE, PAGE_SIZES } from '../../core/constants/app.constants';
import {
  EXPERIENCE_LEVELS,
  JOB_CATEGORIES,
  JOB_TYPES,
  JobFilters,
  SORT_OPTIONS,
  WORK_MODES,
} from '../../core/models';

/** Reads the filters from the URL query. Unknown or invalid values are ignored. */
export function parseFilters(q: ParamMap): JobFilters {
  const list = <T extends string>(key: string, allowed: readonly T[]): T[] | undefined => {
    const values = q.getAll(key).filter((v): v is T => (allowed as readonly string[]).includes(v));
    return values.length ? values : undefined;
  };
  const num = (key: string): number | undefined => {
    const raw = q.get(key);
    if (raw === null || raw.trim() === '') return undefined;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? n : undefined;
  };
  const page = Number(q.get('page'));

  return {
    search: q.get('search')?.trim() || undefined,
    salaryMin: num('salaryMin'),
    salaryMax: num('salaryMax'),
    jobTypes: list('jobTypes', JOB_TYPES),
    experienceLevels: list('experienceLevels', EXPERIENCE_LEVELS),
    workModes: list('workModes', WORK_MODES),
    category: JOB_CATEGORIES.find((c) => c === q.get('category')),
    city: q.get('city')?.trim() || undefined,
    isUrgent: q.get('isUrgent') === 'true' ? true : undefined,
    sortBy: SORT_OPTIONS.find((s) => s === q.get('sortBy')),
    page: Number.isInteger(page) && page > 1 ? page : 1,
    pageSize: PAGE_SIZES.find((s) => String(s) === q.get('pageSize')) ?? DEFAULT_PAGE_SIZE,
  };
}

/** Builds router query params. null removes the param, so defaults never clutter the URL. */
export function toQueryParams(f: JobFilters): Params {
  return {
    search: f.search || null,
    salaryMin: f.salaryMin ?? null,
    salaryMax: f.salaryMax ?? null,
    jobTypes: f.jobTypes?.length ? f.jobTypes : null,
    experienceLevels: f.experienceLevels?.length ? f.experienceLevels : null,
    workModes: f.workModes?.length ? f.workModes : null,
    category: f.category ?? null,
    city: f.city || null,
    isUrgent: f.isUrgent ? 'true' : null,
    sortBy: f.sortBy && f.sortBy !== 'newest' ? f.sortBy : null,
    page: f.page && f.page > 1 ? f.page : null,
    pageSize: f.pageSize && f.pageSize !== DEFAULT_PAGE_SIZE ? f.pageSize : null,
  };
}

/** Number of active filters (search, sort and paging are not counted). */
export function activeFilterCount(f: JobFilters): number {
  return [
    f.salaryMin !== undefined,
    f.salaryMax !== undefined,
    !!f.jobTypes?.length,
    !!f.experienceLevels?.length,
    !!f.workModes?.length,
    !!f.category,
    !!f.city,
    !!f.isUrgent,
  ].filter(Boolean).length;
}
