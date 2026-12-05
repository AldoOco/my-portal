import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';

import { AuthService } from '../services/auth.service';
import { PORTAL_AVATAR, PortalUser } from './portal-menu';

import { ApiResponse } from '../models/api-response.model';
import { unwrap } from '../utils/api-response';

/**
 * Parte de UserEmailResponse (backend) que usa el portal.
 * email e isActive también llegan, pero no se utilizan.
 */
export interface UserEmailResponse {
  id: number;
  firstName: string;
  lastName: string;
  lastLoginAt?: string | null;
}

export const USERS_BY_EMAIL_URL = '/api/v1/Users/infoEmail';

function emptyUser(): PortalUser {
  return { name: '', lastLogin: null, avatar: PORTAL_AVATAR };
}

@Injectable({ providedIn: 'root' })
export class PortalUserService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  /** Id del usuario para futuras consultas al backend. */
  readonly userId = signal<number | null>(null);
  readonly user = signal<PortalUser>(emptyUser());
  readonly loading = signal(false);
  readonly failed = signal(false);

  load(): void {
    const email = this.auth.email;

    if (!email) {
      return;
    }

    this.loading.set(true);
    this.failed.set(false);

    this.http
      .get<ApiResponse<UserEmailResponse>>(
        `${USERS_BY_EMAIL_URL}/${encodeURIComponent(email)}`
      )
      .pipe(unwrap<UserEmailResponse>())
      .subscribe({
        next: profile => {
          const name =
            `${profile.firstName} ${profile.lastName}`.trim() || email;

          this.userId.set(profile.id);
          this.user.update(u => ({
            ...u,
            name,
            lastLogin: this.toDate(profile.lastLoginAt)
          }));
          this.loading.set(false);
        },
        error: () => {
          this.userId.set(null);
          this.user.update(u => ({ ...u, name: email, lastLogin: null }));
          this.failed.set(true);
          this.loading.set(false);
        }
      });
  }

  clear(): void {
    this.userId.set(null);
    this.user.set(emptyUser());
    this.loading.set(false);
    this.failed.set(false);
  }

  private toDate(value?: string | null): Date | null {
    if (!value) {
      return null;
    }

    const date = new Date(value);

    return isNaN(date.getTime()) ? null : date;
  }
}