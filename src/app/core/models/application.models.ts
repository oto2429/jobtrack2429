import { ApplicationId, JobId, UserId } from './api.models';
import { JobStatus } from './enums';

/** There are no application statuses in the API. */
export interface Application {
  id: ApplicationId;
  jobId: JobId;
  jobTitle: string;
  companyName: string;
  jobStatus: JobStatus;
  applicantId: UserId;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  yearsOfExperience: number | null;
  motivation: string;
  hasCv: boolean;
  /** UTC ISO string with "Z" */
  appliedAt: string;
  cvDownloadUrl: string | null;
}

/** Fields sent as multipart/form-data to POST /jobs/{id}/apply. cv is optional. */
export interface ApplyPayload {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  yearsOfExperience: number | null;
  motivation: string;
  cv: File | null;
}
