import { UserId } from './api.models';
import { UserRole } from './enums';

export interface RegisterRequest {
  email: string;
  password: string;
  confirmPassword: string;
  firstName: string;
  lastName: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface ConfirmEmailRequest {
  email: string;
  code: string;
}

export interface AuthUser {
  id: UserId;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  isEmailConfirmed: boolean;
}

/** Response of login and confirm-email. */
export interface AuthResponse {
  accessToken: string;
  /** UTC ISO string with "Z" */
  accessTokenExpiresAt: string;
  user: AuthUser;
}
