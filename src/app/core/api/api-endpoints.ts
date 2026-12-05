import { environment } from '../../../environments/environment';
import { ApplicationId, JobId, UserId } from '../models';

/**
 * Every URL of the backend, copied from its Swagger page.
 * If the backend renames a route, this is the only file to change.
 */
const base = environment.apiUrl;

export const API = {
  auth: {
    register: `${base}/auth/register`,
    login: `${base}/auth/login`,
    confirmEmail: `${base}/auth/confirm-email`,
  },
  jobs: {
    all: `${base}/jobs/all`,
    byId: (id: JobId) => `${base}/jobs/jobById/${id}`,
    my: `${base}/jobs/myjobs`,
    create: `${base}/jobs/create`,
    edit: (id: JobId) => `${base}/jobs/edit/${id}`,
    remove: (id: JobId) => `${base}/jobs/${id}`,
    suggested: (id: JobId) => `${base}/jobs/${id}/suggested`,
    filterCounts: `${base}/jobs/filter-counts`,
  },
  saved: {
    list: `${base}/saved/saved-jobs`,
    save: (jobId: JobId) => `${base}/saved/save-job/${jobId}`,
    remove: (jobId: JobId) => `${base}/saved/delete-saved-job/${jobId}`,
  },
  applications: {
    send: (jobId: JobId) => `${base}/jobs/${jobId}/send-application`,
    my: `${base}/applications/my-applications`,
    byJob: (jobId: JobId) => `${base}/jobs/${jobId}/get-applications-by-id`,
    cv: (id: ApplicationId) => `${base}/applications/${id}/get-cv-by-id`,
    remove: (id: ApplicationId) => `${base}/applications/${id}/delete-application`,
  },
  profile: {
    me: `${base}/profile/get-my-profile`,
    update: `${base}/profile/update-my-profile`,
    changePassword: `${base}/profile/change-password`,
    remove: `${base}/profile/delete-my-account`,
    analytics: `${base}/profile/analytics`,
  },
  admin: {
    users: `${base}/admin/AllUsers`,
    removeUser: (id: UserId) => `${base}/admin/DeleteUserById/${id}`,
  },
} as const;
