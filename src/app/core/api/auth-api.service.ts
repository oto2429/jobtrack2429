import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthResponse, ConfirmEmailRequest, LoginRequest, MessageResponse, RegisterRequest } from '../models';
import { API } from './api-endpoints';

@Injectable({ providedIn: 'root' })
export class AuthApiService {
  private readonly http = inject(HttpClient);

  register(body: RegisterRequest): Observable<MessageResponse> {
    return this.http.post<MessageResponse>(API.auth.register, body);
  }

  login(body: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(API.auth.login, body);
  }

  confirmEmail(body: ConfirmEmailRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(API.auth.confirmEmail, body);
  }
}
