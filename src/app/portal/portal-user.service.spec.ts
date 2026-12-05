import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ok, fail } from '../testing/api-response';
import { PortalUserService, USERS_BY_EMAIL_URL  } from './portal-user.service';

describe('PortalUserService', () => {
  const EMAIL = 'aldo@correo.com';
  const URL = `${USERS_BY_EMAIL_URL}/aldo%40correo.com`;
  let service: PortalUserService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });

    service = TestBed.inject(PortalUserService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('no debe llamar al backend si no hay correo guardado', () => {
    service.load();

    http.expectNone(URL);
    expect(service.loading()).toBe(false);
    expect(service.userId()).toBeNull();
  });

  it('debe guardar el id y mostrar nombre completo y último acceso', () => {
    localStorage.setItem('auth_email', EMAIL);

    service.load();

    expect(service.loading()).toBe(true);

    const req = http.expectOne(URL);

    expect(req.request.method).toBe('GET');

    req.flush(
      ok(
        {
          id: 7,
          firstName: 'Aldo',
          lastName: 'Ocotoxtle Coyotl',
          email: EMAIL,
          isActive: true,
          lastLoginAt: '2026-12-02T22:18:00-06:00'
      }));

    expect(service.userId()).toBe(7);
    expect(service.user().name).toBe('Aldo Ocotoxtle Coyotl');
    expect(service.user().lastLogin?.toISOString()).toBe(
      '2026-12-03T04:18:00.000Z'
    );
    expect(service.loading()).toBe(false);
    expect(service.failed()).toBe(false);
  });

  it('debe aceptar un usuario que nunca ha iniciado sesión', () => {
    localStorage.setItem('auth_email', EMAIL);

    service.load();
    http.expectOne(URL).flush(
      ok(
        {
          id: 7,
          firstName: 'Aldo',
          lastName: 'Coyotl',
          lastLoginAt: null
        }
      ));

    expect(service.user().name).toBe('Aldo Coyotl');
    expect(service.user().lastLogin).toBeNull();
    expect(service.userId()).toBe(7);
  });

  it('debe usar el correo como nombre si el backend no devuelve nombre', () => {
    localStorage.setItem('auth_email', EMAIL);

    service.load();
    http.expectOne(URL).flush(
      ok(
        {
          id: 7,
          firstName: '',
          lastName: ''
        }
      ));

    expect(service.user().name).toBe(EMAIL);
    expect(service.userId()).toBe(7);
  });

  it('debe mostrar el correo y dejar el id vacío si el backend falla', () => {
    localStorage.setItem('auth_email', EMAIL);

    service.load();
    http
      .expectOne(URL)
      .flush(fail('Usuario no encontrado'), { status: 404, statusText: 'Not Found' });

    expect(service.user().name).toBe(EMAIL);
    expect(service.userId()).toBeNull();
    expect(service.failed()).toBe(true);
    expect(service.loading()).toBe(false);
  });

  it('debe tratar success false como fallo', () => {
    localStorage.setItem('auth_email', EMAIL);

    service.load();
    http.expectOne(URL).flush(fail('Usuario inactivo'));

    expect(service.failed()).toBe(true);
    expect(service.userId()).toBeNull();
  });

  it('debe limpiar los datos y el id al cerrar sesión', () => {
    localStorage.setItem('auth_email', EMAIL);

    service.load();
    http
      .expectOne(URL)
      .flush(ok({ id: 7, firstName: 'Aldo', lastName: 'Coyotl' }));
    service.clear();

    expect(service.userId()).toBeNull();
    expect(service.user().name).toBe('');
    expect(service.user().lastLogin).toBeNull();
  });
});