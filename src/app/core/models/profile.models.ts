import { UserId } from './api.models';
import { UserRole } from './enums';

export interface Profile {
  id: UserId;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  headline: string | null;
  about: string | null;
  city: string | null;
  role: UserRole;
  isEmailConfirmed: boolean;
  /** UTC ISO string with "Z" */
  createdAt: string;
}

export interface UpdateProfileRequest {
  firstName: string;
  lastName: string;
  phone: string | null;
  headline: string | null;
  about: string | null;
  city: string | null;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface TopJob {
  id: number;
  title: string;
  applicationsCount: number;
}

export interface EmployerStats {
  totalJobs: number;
  activeJobs: number;
  expiredJobs: number;
  closedJobs: number;
  draftJobs: number;
  totalViews: number;
  totalApplications: number;
  topJobs: TopJob[];
}

export interface CandidateStats {
  totalApplications: number;
  savedJobsCount: number;
}

export interface Analytics {
  employerStats: EmployerStats;
  candidateStats: CandidateStats;
}
