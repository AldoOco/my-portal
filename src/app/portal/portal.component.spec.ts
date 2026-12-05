import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController  } from '@angular/common/http/testing';
import { NgZone } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { PortalComponent } from './portal.component';

import { PortalUserService, USERS_BY_EMAIL_URL } from './portal-user.service';
import { ok } from '../testing/api-response';

describe('PortalComponent', () => {
  let fixture: ComponentFixture<PortalComponent>;
  let component: PortalComponent;
  let element: HTMLElement;

  const clean = (): void => {
    localStorage.clear();
    document.body.classList.remove('portal-dark', 'portal-light');
  };

  beforeEach(async () => {
    clean();

    await TestBed.configureTestingModule({
      imports: [PortalComponent],
      providers: [
        provideRouter([{ path: 'login', children: [] }]),
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(PortalComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement as HTMLElement;

    fixture.detectChanges();
  });

  afterEach(clean);

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('debe iniciar en tema oscuro', () => {
    expect(
      element.querySelector('.portal')!.classList.contains('dark')
    ).toBe(true);
  });

  it('debe aplicar el tema también al body', () => {
    expect(document.body.classList.contains('portal-dark')).toBe(true);
  });

  it('debe cambiar el tema del portal y del body', () => {
    component.theme.toggle();
    fixture.detectChanges();

    expect(
      element.querySelector('.portal')!.classList.contains('dark')
    ).toBe(false);
    expect(document.body.classList.contains('portal-light')).toBe(true);
    expect(document.body.classList.contains('portal-dark')).toBe(false);
  });

  it('debe limpiar las clases del body al destruirse', () => {
    fixture.destroy();

    expect(document.body.classList.contains('portal-dark')).toBe(false);
    expect(document.body.classList.contains('portal-light')).toBe(false);
  });

  it('debe alternar la barra lateral', () => {
    const before = component.collapsed;

    component.toggleSidebar();
    fixture.detectChanges();

    expect(component.collapsed).toBe(!before);
    expect(
      element.querySelector('.sidebar')!.classList.contains('close')
    ).toBe(!before);
  });

  it('debe expandir la barra lateral al pedirlo el buscador', () => {
    component.collapsed = true;
    fixture.detectChanges();

    component.expandSidebar();
    fixture.detectChanges();

    expect(component.collapsed).toBe(false);
  });

  it('debe mostrar las subopciones de la sección activa', () => {
    expect(element.querySelectorAll('.subnav a').length).toBe(
      component.section.children.length
    );
  });

  it('debe cerrar sesión y volver al login', async () => {
    localStorage.setItem('auth_token', 'abc');

    const ngZone = TestBed.inject(NgZone);
    const router = TestBed.inject(Router);

    ngZone.run(() => component.logout());
    await fixture.whenStable();

    expect(localStorage.getItem('auth_token')).toBeNull();
    expect(router.url).toBe('/login');
  });

  it('debe mostrar en la esquina el nombre y el último acceso del backend', () => {
  localStorage.setItem('auth_email', 'aldo@correo.com');

  component.ngOnInit();
  TestBed.inject(HttpTestingController)
    .expectOne(`${USERS_BY_EMAIL_URL}/aldo%40correo.com`)
    .flush(
      ok({
      id: 7,
      firstName: 'Aldo',
      lastName: 'Ocotoxtle Coyotl',
      lastLoginAt: '2026-12-02T22:18:00-06:00'
    }));
  fixture.detectChanges();

  expect(element.querySelector('.name')?.textContent).toContain(
    'Aldo Ocotoxtle Coyotl'
  );
  expect(element.querySelector('.profession')?.textContent).toMatch(/dic/i);
});

  it('debe revocar el refresh token al cerrar sesión', async () => {
    localStorage.setItem('auth_token', 'abc');
    localStorage.setItem('auth_refresh_token', 'r1');

    const ngZone = TestBed.inject(NgZone);
    const router = TestBed.inject(Router);
    const http = TestBed.inject(HttpTestingController);

    ngZone.run(() => component.logout());

    const req = http.expectOne('/api/v1/Auth/logout');

    expect(req.request.body).toEqual({ refreshToken: 'r1' });

    req.flush(ok(null));
    await fixture.whenStable();

    expect(localStorage.getItem('auth_token')).toBeNull();
    expect(router.url).toBe('/login');
  });
});