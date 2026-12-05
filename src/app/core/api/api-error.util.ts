import { HttpErrorResponse } from '@angular/common/http';
import { Observable, from, switchMap, throwError } from 'rxjs';
import { ApiError } from '../models';

/** A failed request in the shape the app works with. status 0 = no connection. */
export interface ApiFailure extends ApiError {
  status: number;
}

function hasCode(body: unknown): body is Partial<ApiError> & { code: string } {
  return typeof body === 'object' && body !== null && typeof (body as { code?: unknown }).code === 'string';
}

function hasErrorsMap(body: unknown): body is { errors: Record<string, string[]> } {
  if (typeof body !== 'object' || body === null) return false;
  const errors = (body as { errors?: unknown }).errors;
  return typeof errors === 'object' && errors !== null;
}

export function toApiFailure(err: unknown): ApiFailure {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return { code: 'NETWORK', message: '', status: 0 };
    }
    const body: unknown = err.error;
    if (hasCode(body)) {
      return { code: body.code, message: body.message ?? '', errors: body.errors, status: err.status };
    }
    // Plain ASP.NET validation response without our "code" field
    if (hasErrorsMap(body)) {
      return { code: 'VALIDATION_ERROR', message: '', errors: body.errors, status: err.status };
    }
    return { code: 'UNKNOWN', message: '', status: err.status };
  }
  return { code: 'UNKNOWN', message: '', status: -1 };
}

/** For blob requests the error body is a Blob: parse it as JSON and rethrow a normal HttpErrorResponse. */
export function rethrowParsedBlobError(err: unknown): Observable<never> {
  if (!(err instanceof HttpErrorResponse) || !(err.error instanceof Blob)) {
    return throwError(() => err);
  }
  const blob: Blob = err.error;
  return from(blob.text()).pipe(
    switchMap((text) => {
      let parsed: unknown = null;
      try {
        parsed = JSON.parse(text);
      } catch {
        // not JSON: keep null
      }
      return throwError(
        () =>
          new HttpErrorResponse({
            error: parsed,
            status: err.status,
            statusText: err.statusText,
            url: err.url ?? undefined,
            headers: err.headers,
          }),
      );
    }),
  );
}
