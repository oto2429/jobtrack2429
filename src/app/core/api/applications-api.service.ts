import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map } from 'rxjs';
import { filenameFromDisposition } from '../utils/download';
import { Application, ApplicationId, ApplyPayload, JobId, PageQuery, Paged } from '../models';
import { API } from './api-endpoints';
import { rethrowParsedBlobError } from './api-error.util';
import { buildParams } from './http-params';

@Injectable({ providedIn: 'root' })
export class ApplicationsApiService {
  private readonly http = inject(HttpClient);

  /** multipart/form-data. Never set Content-Type by hand: the browser adds the boundary. */
  apply(jobId: JobId, payload: ApplyPayload): Observable<Application> {
    const form = new FormData();
    form.append('firstName', payload.firstName);
    form.append('lastName', payload.lastName);
    form.append('email', payload.email);
    form.append('phone', payload.phone);
    if (payload.yearsOfExperience !== null) {
      form.append('yearsOfExperience', String(payload.yearsOfExperience));
    }
    form.append('motivation', payload.motivation);
    if (payload.cv) {
      form.append('cv', payload.cv, payload.cv.name);
    }
    return this.http.post<Application>(API.applications.send(jobId), form);
  }

  my(query: PageQuery = {}): Observable<Paged<Application>> {
    return this.http.get<Paged<Application>>(API.applications.my, { params: buildParams(query) });
  }

  /** Applications received on one of MY jobs (author only). */
  byJob(jobId: JobId, query: PageQuery = {}): Observable<Paged<Application>> {
    return this.http.get<Paged<Application>>(API.applications.byJob(jobId), { params: buildParams(query) });
  }

  /** Emits the file and its name. On failure the error body is parsed from the Blob. */
  downloadCv(id: ApplicationId): Observable<{ blob: Blob; filename: string }> {
    return this.http
      .get(API.applications.cv(id), { responseType: 'blob', observe: 'response' })
      .pipe(
        map((res) => ({
          blob: res.body as Blob,
          filename: filenameFromDisposition(res.headers.get('Content-Disposition'), `cv-${id}.pdf`),
        })),
        catchError((err: unknown) => rethrowParsedBlobError(err)),
      );
  }

  remove(id: ApplicationId): Observable<void> {
    return this.http.delete<void>(API.applications.remove(id));
  }
}
