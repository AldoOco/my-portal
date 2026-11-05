import { TestBed } from '@angular/core/testing';

import { PortalThemeService } from './portal-theme.service';

describe('PortalThemeService', () => {
  const clean = () => {
    localStorage.removeItem('portal-theme');
    document.body.classList.remove('portal-dark', 'portal-light');
  };

  beforeEach(clean);
  afterEach(clean);

  it('debe ser oscuro por defecto', () => {
    expect(TestBed.inject(PortalThemeService).dark()).toBe(true);
  });

  it('debe alternar y guardar la preferencia', () => {
    const service = TestBed.inject(PortalThemeService);

    service.toggle();

    expect(service.dark()).toBe(false);
    expect(localStorage.getItem('portal-theme')).toBe('light');

    service.toggle();

    expect(service.dark()).toBe(true);
    expect(localStorage.getItem('portal-theme')).toBe('dark');
  });

  it('debe recordar el tema claro guardado', () => {
    localStorage.setItem('portal-theme', 'light');

    expect(TestBed.inject(PortalThemeService).dark()).toBe(false);
  });

  it('debe reflejar el tema en el body mientras está adjunto', () => {
    const service = TestBed.inject(PortalThemeService);

    service.attachBody();
    expect(document.body.classList.contains('portal-dark')).toBe(true);

    service.toggle();
    expect(document.body.classList.contains('portal-light')).toBe(true);
    expect(document.body.classList.contains('portal-dark')).toBe(false);

    service.detachBody();
    expect(document.body.classList.contains('portal-light')).toBe(false);
  });
});