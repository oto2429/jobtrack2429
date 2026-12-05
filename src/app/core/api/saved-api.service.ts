import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { JobId, JobListItem, PageQuery, Paged } from '../models';
import { API } from './api-endpoints';
import { buildParams } from './http-params';

@Injectable({ providedIn: 'root' })
export class SavedApiService {
  private readonly http = inject(HttpClient);

  list(query: PageQuery = {}): Observable<Paged<JobListItem>> {
    return this.http.get<Paged<JobListItem>>(API.saved.list, { params: buildParams(query) });
  }

  save(jobId: JobId): Observable<void> {
    return this.http.post<void>(API.saved.save(jobId), null);
  }

  remove(jobId: JobId): Observable<void> {
    return this.http.delete<void>(API.saved.remove(jobId));
  }
}
