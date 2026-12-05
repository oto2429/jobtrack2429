import { JobId, UserId } from './api.models';
import {
  Currency,
  EditableJobStatus,
  ExperienceLevel,
  JobCategory,
  JobStatus,
  JobType,
  SortBy,
  WorkMode,
} from './enums';

/** Item of GET /jobs, /jobs/my, /saved and /jobs/{id}/suggested. No description, logo or expiresAt. */
export interface JobListItem {
  id: JobId;
  title: string;
  companyName: string;
  jobType: JobType;
  workMode: WorkMode;
  experienceLevel: ExperienceLevel;
  category: JobCategory;
  minYears: number | null;
  maxYears: number | null;
  city: string;
  country: string;
  /** UTC ISO string with "Z" */
  postedAt: string;
  salaryMin: number | null;
  salaryMax: number | null;
  currency: Currency;
  isUrgent: boolean;
  status: JobStatus;
  applicantsCount: number;
  isSaved: boolean;
}

/** GET /jobs/{id} */
export interface JobDetails extends JobListItem {
  description: string;
  requirements: string | null;
  /** UTC ISO string with "Z" */
  expiresAt: string;
  viewsCount: number;
  postedByUserId: UserId;
  postedByName: string;
  hasApplied: boolean;
  isOwner: boolean;
}

/** Query of GET /jobs. Arrays are sent as repeated params (HttpParams.append). */
export interface JobFilters {
  search?: string;
  salaryMin?: number;
  salaryMax?: number;
  jobTypes?: JobType[];
  experienceLevels?: ExperienceLevel[];
  workModes?: WorkMode[];
  category?: JobCategory;
  city?: string;
  isUrgent?: boolean;
  sortBy?: SortBy;
  page?: number;
  pageSize?: number;
}

/** GET /jobs/filter-counts. Counted over all public jobs, ignores applied filters. */
export interface FilterCounts {
  total: number;
  urgentCount: number;
  jobTypes: Partial<Record<JobType, number>>;
  experienceLevels: Partial<Record<ExperienceLevel, number>>;
  workModes: Partial<Record<WorkMode, number>>;
  categories: Partial<Record<JobCategory, number>>;
}

/** Body of POST /jobs and PUT /jobs/{id}. PUT replaces everything: always send all fields. */
export interface JobRequest {
  title: string;
  description: string;
  requirements: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  currency: Currency;
  jobType: JobType;
  workMode: WorkMode;
  experienceLevel: ExperienceLevel;
  category: JobCategory;
  minYears: number | null;
  maxYears: number | null;
  city: string;
  country: string;
  isUrgent: boolean;
  /** "YYYY-MM-DD", must be in the future */
  expiresAt: string;
  companyName: string;
  status: EditableJobStatus;
}
