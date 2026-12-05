import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, of, throwError, timeout } from 'rxjs';
import {
  catchError,
  finalize,
  map,
  shareReplay,
  tap
} from 'rxjs/operators';

import { ApiError, ApiResponse } from '../models/api-response.model';
import { LoginData, LoginRequest } from '../models/auth.models';
import { unwrap } from '../utils/api-response';

const AUTH_URL = '/api/v1/Auth';

const TOKEN_KEY = 'auth_token';
const REFRESH_KEY = 'auth_refresh_token';
const EXPIRES_KEY = 'auth_expires_at';
const EMAIL_KEY = 'auth_email';

const REFRESH_MARGIN_MS = 60_000;
const RETRY_DELAY_MS = 30_000;
const LOGOUT_TIMEOUT_MS = 5_000;
const MAX_TIMER_MS = 2_147_483_647;

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  private refreshTimer: ReturnType<typeof setTimeout> | null = null;
  private refreshInFlight$: Observable<LoginData> | null = null;

  constructor() {
    if (this.token) {
      this.scheduleFromExpiry();
    }
  }

  get token(): string | null {
    return this.read(TOKEN_KEY);
  }

  get refreshToken(): string | null {
    return this.read(REFRESH_KEY);
  }

  get email(): string | null {
    return this.read(EMAIL_KEY);
  }

  isLoggedIn(): boolean {
    return !!this.token;
  }

  login(credentials: LoginRequest): Observable<LoginData> {
    return this.http
      .post<ApiResponse<LoginData>>(`${AUTH_URL}/login`, credentials)
      .pipe(
        unwrap<LoginData>(),
        tap(data => {
          this.write(EMAIL_KEY, credentials.email);
          this.saveSession(data);
        })
      );
  }

  refresh(): Observable<LoginData> {
    if (this.refreshInFlight$) {
      return this.refreshInFlight$;
    }

    const refreshToken = this.refreshToken;

    if (!refreshToken) {
      return throwError(
        () => new ApiError('No hay una sesión activa.', [], 401)
      );
    }

    this.refreshInFlight$ = this.http
      .post<ApiResponse<LoginData>>(`${AUTH_URL}/refresh`, { refreshToken })
      .pipe(
        unwrap<LoginData>(),
        tap(data => this.saveSession(data)),
        catchError((error: ApiError) => {
          if (error.status === 0) {
            this.schedule(RETRY_DELAY_MS);
          } else {
            this.expireSession();
          }

          return throwError(() => error);
        }),
        finalize(() => {
          this.refreshInFlight$ = null;
        }),
        shareReplay({ bufferSize: 1, refCount: false })
      );

    return this.refreshInFlight$;
  }

  /** Siempre hay que suscribirse: la sesión local se limpia al terminar. */
  logout(): Observable<void> {
    const refreshToken = this.refreshToken;

    if (!refreshToken) {
      this.clearSession();

      return of(undefined);
    }

    return this.http
      .post<ApiResponse<unknown>>(`${AUTH_URL}/logout`, { refreshToken })
      .pipe(
        timeout(LOGOUT_TIMEOUT_MS),
        map(() => undefined),
        catchError(() => of(undefined)),
        tap(() => this.clearSession())
      );
  }

  clearSession(): void {
    this.cancelTimer();

    if (this.isBrowser) {
      [TOKEN_KEY, REFRESH_KEY, EXPIRES_KEY, EMAIL_KEY].forEach(key =>
        localStorage.removeItem(key)
      );
    }
  }

  private expireSession(): void {
    this.clearSession();
    this.router.navigateByUrl('/login');
  }

  private saveSession(data: LoginData): void {
    this.write(TOKEN_KEY, data.accessToken);
    this.write(REFRESH_KEY, data.refreshToken);
    this.write(EXPIRES_KEY, data.expiresAt);
    this.scheduleFromExpiry();
  }

  private scheduleFromExpiry(): void {
    const expiresAt = Date.parse(this.read(EXPIRES_KEY) ?? '');

    if (isNaN(expiresAt)) {
      return;
    }

    this.schedule(Math.max(expiresAt - Date.now() - REFRESH_MARGIN_MS, 0));
  }

  private schedule(delayMs: number): void {
    if (!this.isBrowser) {
      return;
    }

    this.cancelTimer();
    this.refreshTimer = setTimeout(() => {
      this.refreshTimer = null;
      this.refresh().subscribe({ error: () => undefined });
    }, Math.min(delayMs, MAX_TIMER_MS));
  }

  private cancelTimer(): void {
    if (this.refreshTimer !== null) {
      clearTimeout(this.refreshTimer);
      this.refreshTimer = null;
    }
  }

  private read(key: string): string | null {
    return this.isBrowser ? localStorage.getItem(key) : null;
  }

  private write(key: string, value: string | undefined | null): void {
    if (this.isBrowser && value) {
      localStorage.setItem(key, value);
    }
  }
}