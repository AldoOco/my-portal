import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConnectComponent } from './connect.component';

describe('ConnectComponent', () => {
  let fixture: ComponentFixture<ConnectComponent>;
  let component: ConnectComponent;
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConnectComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(ConnectComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement as HTMLElement;

    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('debe mostrar el nombre del perfil', () => {
    expect(
      element.querySelector('.profile-page h1')?.textContent
    ).toContain('Aldo Ocotoxtle Coyotl');
  });

  it('debe enlazar la descarga del CV', () => {
    const link = element.querySelector<HTMLAnchorElement>(
      '.btn-box a.btn'
    )!;

    expect(link.getAttribute('href')).toContain('.pdf');
  });

  it('debe alternar el estado de una hoja con flip()', () => {
    expect(component.turned[0]).toBe(true);

    component.flip(0);
    fixture.detectChanges();

    expect(component.turned[0]).toBe(false);
    expect(
      element.querySelector('.page-right')!.classList.contains('turn')
    ).toBe(false);
  });
});
