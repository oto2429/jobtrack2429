import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { ToastService } from '../ui/toast.service';

/** Guests are sent to the login page; "reason=page" shows the "authorization required" banner. */
function toLogin(router: Router, returnUrl: string) {
  return router.createUrlTree(['/login'], { queryParams: { returnUrl, reason: 'page' } });
}

/** Any logged-in user (used for /profile). */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.hasValidSession() ? true : toLogin(router, state.url);
};

/** Logged-in non-admin (Saved, Applications, My Jobs). An Admin has no use for them and goes to "/". */
export const userGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.hasValidSession()) return toLogin(router, state.url);
  return auth.isAdmin() ? router.createUrlTree(['/']) : true;
};

/** Login, register and verify-email are for guests only. */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.hasValidSession() ? router.createUrlTree(['/']) : true;
};

export const adminGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.hasValidSession()) return toLogin(router, state.url);
  if (auth.isAdmin()) return true;
  inject(ToastService).showKey('error', 'auth.noAccess');
  return router.createUrlTree(['/']);
};
