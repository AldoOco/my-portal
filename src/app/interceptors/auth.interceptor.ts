import {
  HttpErrorResponse,
  HttpInterceptorFn
} from '@angular/common/http';
import { inject } from '@angular/core';
import { throwError } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';

import { AuthService } from '../services/auth.service';

const WITHOUT_TOKEN = ['/Auth/login', '/Auth/refresh'];
const WITHOUT_RETRY = [...WITHOUT_TOKEN, '/Auth/logout'];

const matches = (url: string, paths: string[]): boolean =>
  paths.some(path => url.endsWith(path));

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);

  if (!req.url.startsWith('/api/') || matches(req.url, WITHOUT_TOKEN)) {
    return next(req);
  }

  const send = (token: string | null) =>
    next(
      token
        ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
        : req
    );

  return send(auth.token).pipe(
    catchError((error: unknown) => {
      const canRetry =
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        !matches(req.url, WITHOUT_RETRY) &&
        !!auth.refreshToken;

      if (!canRetry) {
        return throwError(() => error);
      }

      return auth.refresh().pipe(switchMap(data => send(data.accessToken)));
    })
  );
};