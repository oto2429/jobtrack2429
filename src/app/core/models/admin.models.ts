import { UserId } from './api.models';

export interface AdminUser {
  id: UserId;
  email: string;
  firstName: string;
  lastName: string;
  city: string | null;
  isEmailConfirmed: boolean;
  /** UTC ISO string with "Z" */
  createdAt: string;
  jobsCount: number;
  applicationsCount: number;
}
