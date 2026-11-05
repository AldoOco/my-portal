import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { PORTAL_MENU, PORTAL_USER } from '../portal-menu';
import { PortalThemeService } from '../portal-theme.service';
import { PortalSidebarComponent } from './sidebar.component';

describe('PortalSidebarComponent', () => {
  let fixture: ComponentFixture<PortalSidebarComponent>;
  let component: PortalSidebarComponent;
  let element: HTMLElement;

  const links = () =>
    Array.from(element.querySelectorAll<HTMLAnchorElement>('li a.item'));

  beforeEach(async () => {
    localStorage.removeItem('portal-theme');

    await TestBed.configureTestingModule({
      imports: [PortalSidebarComponent],
      providers: [provideRouter([])]
    }).compileComponents();

    fixture = TestBed.createComponent(PortalSidebarComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement as HTMLElement;

    fixture.componentRef.setInput('sections', PORTAL_MENU);
    fixture.componentRef.setInput('user', PORTAL_USER);
    fixture.componentRef.setInput('activeSectionId', 'revenue');
    fixture.detectChanges();
  });

  afterEach(() => localStorage.removeItem('portal-theme'));

  it('debe mostrar el nombre y el rol del usuario', () => {
    expect(element.querySelector('.name')?.textContent).toContain(
      PORTAL_USER.name
    );
    expect(element.querySelector('.profession')?.textContent).toContain(
      PORTAL_USER.role
    );
  });

  it('debe mostrar una opción por cada sección del menú', () => {
    expect(links().length).toBe(PORTAL_MENU.length);
  });

  it('debe marcar la sección activa', () => {
    const active = links().filter(link => link.classList.contains('active'));

    expect(active.length).toBe(1);
    expect(active[0].textContent).toContain('Revenue');
  });

  it('debe filtrar las opciones con el buscador', () => {
    const input = element.querySelector<HTMLInputElement>(
      '.search-box input'
    )!;

    input.value = 'rev';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(links().length).toBe(1);
    expect(links()[0].textContent).toContain('Revenue');
  });

  it('debe avisar al contraer o expandir el menú', () => {
    let toggles = 0;
    component.toggleCollapsed.subscribe(() => toggles++);

    element.querySelector<HTMLButtonElement>('.toggle')!.click();

    expect(toggles).toBe(1);
  });

  it('debe avisar al cerrar sesión', () => {
    let emitted = false;
    component.logout.subscribe(() => (emitted = true));

    element
      .querySelector<HTMLButtonElement>('.bottom-content button.item')!
      .click();

    expect(emitted).toBe(true);
  });

  it('debe cambiar el tema con el interruptor', () => {
    const theme = TestBed.inject(PortalThemeService);

    expect(theme.dark()).toBe(true);

    element.querySelector<HTMLButtonElement>('.toggle-switch')!.click();
    fixture.detectChanges();

    expect(theme.dark()).toBe(false);
    expect(element.querySelector('.mode-text')?.textContent).toContain(
      'Modo oscuro'
    );
  });
});
