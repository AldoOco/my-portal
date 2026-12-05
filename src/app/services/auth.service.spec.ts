import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { TestBed, fakeAsync, tick } from '@angular/core/testing';

import { AuthService } from './auth.service';

import { ApiError } from '../models/api-response.model';
import { fail, ok } from '../testing/api-response';
import { Router } from '@angular/router';

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;

  const FUTURE = () => new Date(Date.now() + 3_600_000).toISOString();

//   const LOGIN_DATA = {
//   accessToken: 'abc',
//   refreshToken: 'refresh',
//   expiresAt: '2026-12-04T02:52:50Z'
// };

  const LOGIN_DATA = {
    accessToken: 'abc',
    refreshToken: 'refresh',
    expiresAt: new Date(Date.now() + 3_600_000).toISOString()
  };

  beforeEach(() => {
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });

    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
      TestBed.inject(AuthService).clearSession();
      http.verify();
      localStorage.clear();
    //http.verify()
  });

  it('debe enviar las credenciales y guardar el token', () => {
    const credentials = { email: 'a@b.com', password: 'x' };

    service.login(credentials).subscribe();

    const req = http.expectOne('/api/v1/Auth/login');

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(credentials);

    req.flush(ok(LOGIN_DATA));

    expect(service.token).toBe('abc');
    //expect(service.isLoggedIn()).toBe(true);
  });

  it('debe borrar el token al cerrar sesión', () => {
    localStorage.setItem('auth_token', 'abc');

    service.logout();

    expect(service.isLoggedIn()).toBe(false);
  });

  it('debe guardar el correo al iniciar sesión', () => {
    service.login({ email: 'a@b.com', password: 'x' }).subscribe();
    http.expectOne('/api/v1/Auth/login').flush(ok(LOGIN_DATA));

    expect(service.email).toBe('a@b.com');
  });

  it('debe borrar token y correo al cerrar sesión', () => {
    localStorage.setItem('auth_token', 'abc');
    localStorage.setItem('auth_email', 'a@b.com');

    service.logout();

    expect(service.token).toBeNull();
    expect(service.email).toBeNull();
  });

  it('debe fallar con ApiError si las credenciales son inválidas', () => {
    let error: unknown;

    service
      .login({ email: 'a@b.com', password: 'mal' })
      .subscribe({ error: e => (error = e) });

    http
      .expectOne('/api/v1/Auth/login')
      .flush(fail('Credenciales inválidas'), {
        status: 401,
        statusText: 'Unauthorized'
      });

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).message).toBe('Credenciales inválidas');
  expect(service.token).toBeNull();
  });

  it('debe guardar refresh token y expiración al iniciar sesión', () => {
  service.login({ email: 'a@b.com', password: 'x' }).subscribe();
  http.expectOne('/api/v1/Auth/login').flush(ok(LOGIN_DATA));

  expect(service.refreshToken).toBe('refresh');
  expect(localStorage.getItem('auth_expires_at')).toBe(LOGIN_DATA.expiresAt);
});

it('debe renovar con el refresh token y reemplazar los tokens', () => {
  localStorage.setItem('auth_token', 'viejo');
  localStorage.setItem('auth_refresh_token', 'r1');

  service.refresh().subscribe();

  const req = http.expectOne('/api/v1/Auth/refresh');

  expect(req.request.method).toBe('POST');
  expect(req.request.body).toEqual({ refreshToken: 'r1' });

  req.flush(ok({ accessToken: 'nuevo', refreshToken: 'r2', expiresAt: FUTURE() }));

  expect(service.token).toBe('nuevo');
  expect(service.refreshToken).toBe('r2');
});

it('debe conservar el refresh token si el backend no manda uno nuevo', () => {
  localStorage.setItem('auth_refresh_token', 'r1');

  service.refresh().subscribe();
  http
    .expectOne('/api/v1/Auth/refresh')
    .flush(ok({ accessToken: 'nuevo', refreshToken: '', expiresAt: FUTURE() }));

  expect(service.refreshToken).toBe('r1');
});

it('debe compartir una sola petición si se renueva varias veces a la vez', () => {
  localStorage.setItem('auth_refresh_token', 'r1');

  service.refresh().subscribe();
  service.refresh().subscribe();

  http
    .expectOne('/api/v1/Auth/refresh')
    .flush(ok({ accessToken: 'nuevo', refreshToken: 'r2', expiresAt: FUTURE() }));
});

it('debe cerrar la sesión y volver al login si el refresh es rechazado', () => {
  const navigate = spyOn(TestBed.inject(Router), 'navigateByUrl').and.returnValue(
    Promise.resolve(true)
  );

  localStorage.setItem('auth_token', 'viejo');
  localStorage.setItem('auth_refresh_token', 'r1');

  service.refresh().subscribe({ error: () => undefined });
  http
    .expectOne('/api/v1/Auth/refresh')
    .flush(fail('Refresh token inválido'), { status: 401, statusText: 'Unauthorized' });

  expect(service.token).toBeNull();
  expect(service.refreshToken).toBeNull();
  expect(navigate).toHaveBeenCalledWith('/login');
});

it('debe conservar la sesión si el refresh falla por falta de conexión', () => {
  const navigate = spyOn(TestBed.inject(Router), 'navigateByUrl');

  localStorage.setItem('auth_token', 'viejo');
  localStorage.setItem('auth_refresh_token', 'r1');

  service.refresh().subscribe({ error: () => undefined });
  http.expectOne('/api/v1/Auth/refresh').error(new ProgressEvent('error'));

  expect(service.token).toBe('viejo');
  expect(navigate).not.toHaveBeenCalled();

  service.clearSession();
});

it('debe renovar solo antes de que expire el token', fakeAsync(() => {
  service.login({ email: 'a@b.com', password: 'x' }).subscribe();
  http.expectOne('/api/v1/Auth/login').flush(
    ok({
      accessToken: 'abc',
      refreshToken: 'r1',
      expiresAt: new Date(Date.now() + 5 * 60_000).toISOString()
    })
  );

  tick(3 * 60_000);
  http.expectNone('/api/v1/Auth/refresh');

  tick(60_000 + 1);
  http
    .expectOne('/api/v1/Auth/refresh')
    .flush(ok({ accessToken: 'nuevo', refreshToken: 'r2', expiresAt: FUTURE() }));

  service.clearSession();
}));

it('debe revocar el refresh token en el backend y limpiar la sesión', () => {
  localStorage.setItem('auth_token', 'abc');
  localStorage.setItem('auth_refresh_token', 'r1');
  localStorage.setItem('auth_email', 'a@b.com');

  service.logout().subscribe();

  const req = http.expectOne('/api/v1/Auth/logout');

  expect(req.request.body).toEqual({ refreshToken: 'r1' });

  req.flush(ok(null));

  expect(service.token).toBeNull();
  expect(service.refreshToken).toBeNull();
  expect(service.email).toBeNull();
});

it('debe cerrar la sesión local aunque el backend falle', () => {
  localStorage.setItem('auth_token', 'abc');
  localStorage.setItem('auth_refresh_token', 'r1');

  service.logout().subscribe();
  http.expectOne('/api/v1/Auth/logout').error(new ProgressEvent('error'));

  expect(service.token).toBeNull();
  expect(service.refreshToken).toBeNull();
});

it('no debe llamar al backend al cerrar sesión si no hay refresh token', () => {
  localStorage.setItem('auth_token', 'abc');

  service.logout().subscribe();

  http.expectNone('/api/v1/Auth/logout');
  expect(service.token).toBeNull();
});
});