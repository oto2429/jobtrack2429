import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { STORAGE_KEYS } from '../constants/app.constants';
import { safeStorage } from '../utils/safe-storage';


interface StoredSession {
  token: string;
  expiresAt: string;
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const isApi = req.url.startsWith(environment.apiUrl);
  const isAuthRoute = req.url.startsWith(`${environment.apiUrl}/auth/`);

  let token: string | null = null;

  const raw = safeStorage.get(STORAGE_KEYS.session);

  if (raw) {
    try {
      const session = JSON.parse(raw) as StoredSession;

      if (
        typeof session.token === 'string' &&
        typeof session.expiresAt === 'string' &&
        Date.parse(session.expiresAt) > Date.now()
      ) {
        token = session.token;
      }
    } catch {
      token = null;
    }
  }

  const outgoing =
    isApi && !isAuthRoute && token
      ? req.clone({
          setHeaders: {
            Authorization: `Bearer ${token}`,
          },
        })
      : req;

  return next(outgoing).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse && err.status === 401 && outgoing !== req) {
        safeStorage.remove(STORAGE_KEYS.session);
        window.location.href = '/login';
      }

      return throwError(() => err);
    }),
  );
};