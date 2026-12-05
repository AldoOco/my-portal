import { ApiResponse } from './api-response.model';

/** Cuerpo de POST /api/v1/Auth/login */
export interface LoginRequest {
  email: string;
  password: string;
}

/** Usuario que acompaña la respuesta del login (el portal no lo usa hoy). */
export interface AuthUser {
  id: string;
  userId: number;
  firstName: string;
  lastName: string;
  email: string;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

/**
 * Contenido de `data` en las respuestas de login y refresh.
 * `user` es opcional porque Refresh puede no incluirlo.
 */
export interface LoginData {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
  user?: AuthUser;
}

/** Cuerpo de POST /api/v1/Auth/refresh */
export interface RefreshTokenRequest {
  refreshToken: string;
}

/** Cuerpo de POST /api/v1/Auth/logout */
export interface LogoutRequest {
  refreshToken: string;
}

export type LoginResponse = ApiResponse<LoginData>;
export type RefreshResponse = ApiResponse<LoginData>;