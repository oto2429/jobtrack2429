import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AdminUser, PageQuery, Paged, UserId } from '../models';
import { API } from './api-endpoints';
import { buildParams } from './http-params';

@Injectable({ providedIn: 'root' })
export class AdminApiService {
  private readonly http = inject(HttpClient);

  users(query: PageQuery & { search?: string } = {}): Observable<Paged<AdminUser>> {
    return this.http.get<Paged<AdminUser>>(API.admin.users, { params: buildParams(query) });
  }

  removeUser(id: UserId): Observable<void> {
    return this.http.delete<void>(API.admin.removeUser(id));
  }
}
