import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { PortalSection } from '../portal-menu';
import { PortalSubnavComponent } from './subnav.component';

const SECTION: PortalSection = {
  id: 'revenue',
  label: 'Revenue',
  icon: 'bx-bar-chart-alt-2',
  children: [
    { id: 'a', label: 'Uno' },
    { id: 'b', label: 'Dos' },
    { id: 'c', label: 'Tres' }
  ]
};

describe('PortalSubnavComponent', () => {
  let fixture: ComponentFixture<PortalSubnavComponent>;
  let element: HTMLElement;

  const search = () =>
    element.querySelector<HTMLInputElement>('.subnav-search input')!;

  const type = (value: string) => {
    search().value = value;
    search().dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };

  const links = () =>
    Array.from(element.querySelectorAll<HTMLAnchorElement>('a'));

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PortalSubnavComponent],
      providers: [provideRouter([])]
    }).compileComponents();

    fixture = TestBed.createComponent(PortalSubnavComponent);
    element = fixture.nativeElement as HTMLElement;

    fixture.componentRef.setInput('section', SECTION);
    fixture.componentRef.setInput('activeItemId', 'b');
    fixture.detectChanges();
  });

  it('debe mostrar un botón por cada subopción', () => {
    expect(links().map(link => link.textContent?.trim())).toEqual([
      'Uno',
      'Dos',
      'Tres'
    ]);
  });

  it('debe enlazar cada botón con su ruta', () => {
    expect(links()[0].getAttribute('href')).toBe('/portal/revenue/a');
  });

  it('debe marcar la subopción activa', () => {
    expect(links()[1].classList.contains('active')).toBe(true);
    expect(links()[1].getAttribute('aria-current')).toBe('page');
    expect(links()[0].classList.contains('active')).toBe(false);
  });

  it('debe reflejar los botones que se agregan o se quitan', () => {
    fixture.componentRef.setInput('section', {
      ...SECTION,
      children: [...SECTION.children, { id: 'd', label: 'Cuatro' }]
    });
    fixture.detectChanges();

    expect(links().length).toBe(4);

    fixture.componentRef.setInput('section', {
      ...SECTION,
      children: [SECTION.children[0]]
    });
    fixture.detectChanges();

    expect(links().length).toBe(1);
  });

  it('debe filtrar las subopciones con el buscador', () => {
    type('dos');

    expect(links().length).toBe(1);
    expect(links()[0].textContent).toContain('Dos');
  });

  it('debe ignorar mayúsculas y acentos', () => {
    fixture.componentRef.setInput('section', {
      ...SECTION,
      children: [{ id: 'm', label: 'Métricas' }, ...SECTION.children]
    });
    fixture.detectChanges();

    type('METRICAS');

    expect(links().length).toBe(1);
    expect(links()[0].textContent).toContain('Métricas');
  });

  it('debe avisar cuando no hay resultados', () => {
    type('zzz');

    expect(links().length).toBe(0);
    expect(element.querySelector('.no-results')).toBeTruthy();
  });

  it('debe vaciar la búsqueda al cambiar de sección', () => {
    type('dos');

    fixture.componentRef.setInput('section', {
      id: 'settings',
      label: 'Configuración',
      icon: 'bx-cog',
      children: [{ id: 'perfil', label: 'Perfil' }]
    });
    fixture.detectChanges();

    expect(search().value).toBe('');
    expect(links().length).toBe(1);
});

  it('debe abrir la primera coincidencia al pulsar Enter', () => {
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.returnValue(
      Promise.resolve(true)
    );

    type('tres');
    search().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));

    expect(navigate).toHaveBeenCalledWith(['/portal', 'revenue', 'c']);
  });
});