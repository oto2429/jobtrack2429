import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { AuthApiService } from '../api/auth-api.service';
import { STORAGE_KEYS } from '../constants/app.constants';
import {
  AuthResponse,
  AuthUser,
  ConfirmEmailRequest,
  LoginRequest,
  MessageResponse,
  RegisterRequest,
} from '../models';
import { ToastService } from '../ui/toast.service';
import { safeSession, safeStorage } from '../utils/safe-storage';

interface StoredSession {
  token: string;
  expiresAt: string;
  user: AuthUser;
}

/** Email waiting for confirmation. The password lives in memory only (never stored). */
export interface PendingVerification {
  email: string;
  password: string | null;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(AuthApiService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  private readonly session = signal<StoredSession | null>(this.loadSession());
  private readonly pendingState = signal<PendingVerification | null>(this.loadPending());

  readonly user = computed(() => this.session()?.user ?? null);
  readonly token = computed(() => this.session()?.token ?? null);
  readonly isLoggedIn = computed(() => this.session() !== null);
  readonly isAdmin = computed(() => this.user()?.role === 'Admin');
  readonly pending = this.pendingState.asReadonly();

  // ---- API calls
  register(body: RegisterRequest): Observable<MessageResponse> {
    return this.api.register(body);
  }

  login(body: LoginRequest): Observable<AuthResponse> {
    return this.api.login(body).pipe(tap((res) => this.startSession(res)));
  }

  confirmEmail(body: ConfirmEmailRequest): Observable<AuthResponse> {
    return this.api.confirmEmail(body).pipe(tap((res) => this.startSession(res)));
  }

  // ---- Session
  /** True only for an existing, not expired session. An expired one is cleared here. */
  hasValidSession(): boolean {
    const s = this.session();
    if (!s) return false;
    if (this.isExpired(s.expiresAt)) {
      this.clearSession();
      return false;
    }
    return true;
  }

  /** There is no logout endpoint: logging out just clears the stored session. */
  logout(): void {
    this.clearSession();
    this.clearPending();
    void this.router.navigateByUrl('/');
  }

  /** Called by the interceptor on a 401 for a request that carried a token. */
  handleExpiredSession(): void {
    if (!this.session()) return; // already handled by a parallel request
    this.clearSession();
    this.toast.showKey('error', 'auth.sessionExpired');
    const current = this.router.url;
    if (!current.startsWith('/login')) {
      void this.router.navigate(['/login'], { queryParams: { returnUrl: current } });
    }
  }

  // ---- Email verification state
  startVerification(email: string, password: string | null): void {
    this.pendingState.set({ email, password });
    safeSession.set(STORAGE_KEYS.pendingEmail, email);
  }

  clearPending(): void {
    this.pendingState.set(null);
    safeSession.remove(STORAGE_KEYS.pendingEmail);
  }

  // ---- internals
  private startSession(res: AuthResponse): void {
    const stored: StoredSession = { token: res.accessToken, expiresAt: res.accessTokenExpiresAt, user: res.user };
    safeStorage.set(STORAGE_KEYS.session, JSON.stringify(stored));
    this.session.set(stored);
    this.clearPending();
  }

  private clearSession(): void {
    safeStorage.remove(STORAGE_KEYS.session);
    this.session.set(null);
  }

  private isExpired(expiresAt: string): boolean {
    const time = Date.parse(expiresAt);
    return Number.isNaN(time) || time <= Date.now();
  }

  private loadSession(): StoredSession | null {
    const raw = safeStorage.get(STORAGE_KEYS.session);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as Partial<StoredSession>;
      if (typeof parsed.token !== 'string' || typeof parsed.expiresAt !== 'string' || !parsed.user) {
        throw new Error('bad session');
      }
      if (this.isExpired(parsed.expiresAt)) {
        throw new Error('expired');
      }
      return { token: parsed.token, expiresAt: parsed.expiresAt, user: parsed.user };
    } catch {
      safeStorage.remove(STORAGE_KEYS.session);
      return null;
    }
  }

  private loadPending(): PendingVerification | null {
    const email = safeSession.get(STORAGE_KEYS.pendingEmail);
    return email ? { email, password: null } : null;
  }
}
