import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { FilterCounts, JobDetails, JobFilters, JobId, JobListItem, JobRequest, PageQuery, Paged } from '../models';
import { API } from './api-endpoints';
import { buildParams } from './http-params';

@Injectable({ providedIn: 'root' })
export class JobsApiService {
  private readonly http = inject(HttpClient);

  list(filters: JobFilters): Observable<Paged<JobListItem>> {
    return this.http.get<Paged<JobListItem>>(API.jobs.all, { params: buildParams(filters) });
  }

  byId(id: JobId): Observable<JobDetails> {
    return this.http.get<JobDetails>(API.jobs.byId(id));
  }

  suggested(id: JobId, count = 4): Observable<JobListItem[]> {
    return this.http.get<JobListItem[]>(API.jobs.suggested(id), { params: buildParams({ count }) });
  }

  filterCounts(): Observable<FilterCounts> {
    return this.http.get<FilterCounts>(API.jobs.filterCounts);
  }

  my(query: PageQuery = {}): Observable<Paged<JobListItem>> {
    return this.http.get<Paged<JobListItem>>(API.jobs.my, { params: buildParams(query) });
  }

  create(body: JobRequest): Observable<JobDetails> {
    return this.http.post<JobDetails>(API.jobs.create, body);
  }

  /** PUT replaces everything: always send all fields. */
  update(id: JobId, body: JobRequest): Observable<JobDetails> {
    return this.http.put<JobDetails>(API.jobs.edit(id), body);
  }

  remove(id: JobId): Observable<void> {
    return this.http.delete<void>(API.jobs.remove(id));
  }

  // NOTE: "close job" (PATCH /jobs/{id}/close in the original contract) is NOT in the
  // Swagger page, so it is not implemented until the real route is known.
}
