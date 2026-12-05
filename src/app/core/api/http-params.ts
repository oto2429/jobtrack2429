import { HttpParams } from '@angular/common/http';

/**
 * Builds query params. Arrays become repeated params (jobTypes=A&jobTypes=B).
 * undefined, null and empty strings are skipped.
 */
export function buildParams(source: object): HttpParams {
  let params = new HttpParams();
  for (const [key, value] of Object.entries(source)) {
    if (value === undefined || value === null || value === '') continue;
    if (Array.isArray(value)) {
      for (const item of value) {
        params = params.append(key, String(item));
      }
    } else {
      params = params.append(key, String(value));
    }
  }
  return params;
}
