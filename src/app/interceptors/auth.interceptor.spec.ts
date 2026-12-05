import {
  HttpClient,
  provideHttpClient,
  withInterceptors
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { AuthService } from '../services/auth.service';
import { fail, ok } from '../testing/api-response';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  const FUTURE = () => new Date(Date.now() + 3_600_000).toISOString();
  let client: HttpClient;
  let http: HttpTestingController;
  let auth: AuthService;

  const header = (req: { request: { headers: { get(n: string): string | null } } }) =>
    req.request.headers.get('Authorization');

  beforeEach(() => {
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting()
      ]
    });

    client = TestBed.inject(HttpClient);
    http = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
  });

  afterEach(() => {
    auth.clearSession();
    http.verify();
    localStorage.clear();
  });

  it('debe agregar el token a las peticiones de la API', () => {
    localStorage.setItem('auth_token', 'abc');

    client.get('/api/v1/x').subscribe();

    expect(header(http.expectOne('/api/v1/x'))).toBe('Bearer abc');
  });

  it('no debe agregar nada si no hay sesión ni a otras URLs', () => {
    client.get('/api/v1/x').subscribe();
    client.get('https://otro-sitio.com/datos').subscribe();

    expect(header(http.expectOne('/api/v1/x'))).toBeNull();
    expect(header(http.expectOne('https://otro-sitio.com/datos'))).toBeNull();
  });

  it('no debe enviar el token al login ni al refresh', () => {
    localStorage.setItem('auth_token', 'abc');

    client.post('/api/v1/Auth/login', {}).subscribe();
    client.post('/api/v1/Auth/refresh', {}).subscribe();

    expect(header(http.expectOne('/api/v1/Auth/login'))).toBeNull();
    expect(header(http.expectOne('/api/v1/Auth/refresh'))).toBeNull();
  });

  it('debe enviar el token al logout', () => {
    localStorage.setItem('auth_token', 'abc');

    client.post('/api/v1/Auth/logout', {}).subscribe();

    expect(header(http.expectOne('/api/v1/Auth/logout'))).toBe('Bearer abc');
  });

  it('debe renovar el token ante un 401 y reintentar una vez', () => {
    localStorage.setItem('auth_token', 'viejo');
    localStorage.setItem('auth_refresh_token', 'r1');

    let result: unknown;

    client.get('/api/v1/x').subscribe(r => (result = r));

    http
      .expectOne('/api/v1/x')
      .flush({}, { status: 401, statusText: 'Unauthorized' });

    http
      .expectOne('/api/v1/Auth/refresh')
      .flush(ok({ accessToken: 'nuevo', refreshToken: 'r2', expiresAt: FUTURE() }));

    const retry = http.expectOne('/api/v1/x');

    expect(header(retry)).toBe('Bearer nuevo');

    retry.flush({ ok: 1 });

    expect(result).toEqual({ ok: 1 });
  });

  it('debe fallar y volver al login si el refresh también es rechazado', () => {
    const navigate = spyOn(TestBed.inject(Router), 'navigateByUrl').and.returnValue(
      Promise.resolve(true)
    );

    localStorage.setItem('auth_token', 'viejo');
    localStorage.setItem('auth_refresh_token', 'r1');

    let failed = false;

    client.get('/api/v1/x').subscribe({ error: () => (failed = true) });

    http
      .expectOne('/api/v1/x')
      .flush({}, { status: 401, statusText: 'Unauthorized' });
    http
      .expectOne('/api/v1/Auth/refresh')
      .flush(fail('Refresh token inválido'), {
        status: 401,
        statusText: 'Unauthorized'
      });

    expect(failed).toBe(true);
    expect(auth.token).toBeNull();
    expect(navigate).toHaveBeenCalledWith('/login');
  });

  it('no debe intentar renovar si no hay refresh token', () => {
    localStorage.setItem('auth_token', 'viejo');

    let failed = false;

    client.get('/api/v1/x').subscribe({ error: () => (failed = true) });

    http
      .expectOne('/api/v1/x')
      .flush({}, { status: 401, statusText: 'Unauthorized' });
    http.expectNone('/api/v1/Auth/refresh');

    expect(failed).toBe(true);
  });

  it('no debe renovar cuando el login devuelve 401', () => {
    localStorage.setItem('auth_refresh_token', 'r1');

    client.post('/api/v1/Auth/login', {}).subscribe({ error: () => undefined });

    http
      .expectOne('/api/v1/Auth/login')
      .flush({}, { status: 401, statusText: 'Unauthorized' });
    http.expectNone('/api/v1/Auth/refresh');
  });
});