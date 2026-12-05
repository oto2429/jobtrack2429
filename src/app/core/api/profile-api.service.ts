import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Analytics, ChangePasswordRequest, MessageResponse, Profile, UpdateProfileRequest } from '../models';
import { API } from './api-endpoints';

@Injectable({ providedIn: 'root' })
export class ProfileApiService {
  private readonly http = inject(HttpClient);

  get(): Observable<Profile> {
    return this.http.get<Profile>(API.profile.me);
  }

  update(body: UpdateProfileRequest): Observable<Profile> {
    return this.http.put<Profile>(API.profile.update, body);
  }

  changePassword(body: ChangePasswordRequest): Observable<MessageResponse> {
    return this.http.put<MessageResponse>(API.profile.changePassword, body);
  }

  remove(): Observable<void> {
    return this.http.delete<void>(API.profile.remove);
  }

  analytics(): Observable<Analytics> {
    return this.http.get<Analytics>(API.profile.analytics);
  }
}
