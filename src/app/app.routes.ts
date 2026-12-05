import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard, userGuard } from './core/guards/guards';

const placeholder = () =>
  import('./shared/components/placeholder-page/placeholder-page').then((m) => m.PlaceholderPage);

const jobDetails = () =>
  import('./features/jobs/job-details/job-details').then((m) => m.JobDetailsPage);

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./features/jobs/find-work/find-work').then((m) => m.FindWorkPage),
  },

  // Job details: one page for every job. The slug is cosmetic and ignored.
  { path: 'jobs/:id', loadComponent: jobDetails },
  { path: 'jobs/:id/:slug', loadComponent: jobDetails },

  // Guests only
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/register/register').then((m) => m.Register),
  },
  {
    path: 'verify-email',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/verify-email/verify-email').then((m) => m.VerifyEmail),
  },

  // Logged-in non-admin users (pages are built in later phases)
  { path: 'saved', canActivate: [userGuard], loadComponent: placeholder, data: { titleKey: 'nav.saved' } },
  { path: 'applications', canActivate: [userGuard], loadComponent: placeholder, data: { titleKey: 'nav.applications' } },
  { path: 'my-jobs', canActivate: [userGuard], loadComponent: placeholder, data: { titleKey: 'nav.myJobs' } },
  { path: 'my-jobs/new', canActivate: [userGuard], loadComponent: placeholder, data: { titleKey: 'nav.postJob' } },
  { path: 'my-jobs/:id/edit', canActivate: [userGuard], loadComponent: placeholder, data: { titleKey: 'nav.myJobs' } },

  // Any logged-in user
  { path: 'profile', canActivate: [authGuard], loadComponent: placeholder, data: { titleKey: 'nav.profile' } },

  // Admin only
  { path: 'admin', canActivate: [adminGuard], loadComponent: placeholder, data: { titleKey: 'nav.admin' } },

  {
    path: '**',
    loadComponent: () => import('./features/not-found/not-found').then((m) => m.NotFoundPage),
  },
];
