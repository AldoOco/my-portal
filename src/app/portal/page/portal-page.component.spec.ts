import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  ActivatedRoute,
  ParamMap,
  Router,
  convertToParamMap,
  provideRouter
} from '@angular/router';
import { BehaviorSubject } from 'rxjs';

import { PortalPageComponent } from './portal-page.component';

describe('PortalPageComponent', () => {
  let fixture: ComponentFixture<PortalPageComponent>;
  let component: PortalPageComponent;
  let element: HTMLElement;
  let params$: BehaviorSubject<ParamMap>;
  let navigateSpy: jasmine.Spy;

  beforeEach(async () => {
    params$ = new BehaviorSubject<ParamMap>(
      convertToParamMap({ section: 'revenue', item: 'ingresos' })
    );

    await TestBed.configureTestingModule({
      imports: [PortalPageComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { paramMap: params$ } }
      ]
    }).compileComponents();

    navigateSpy = spyOn(
      TestBed.inject(Router),
      'navigateByUrl'
    ).and.returnValue(Promise.resolve(true));

    fixture = TestBed.createComponent(PortalPageComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement as HTMLElement;

    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('debe mostrar el título y la ruta de la subopción', () => {
    expect(element.querySelector('h1')?.textContent).toContain('Ingresos');
    expect(element.querySelector('.crumb')?.textContent).toContain(
      'Revenue / Ingresos'
    );
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('debe actualizarse cuando cambian los parámetros de la ruta', () => {
    params$.next(
      convertToParamMap({ section: 'dashboard', item: 'resumen' })
    );
    fixture.detectChanges();

    expect(element.querySelector('h1')?.textContent).toContain('Resumen');
    expect(element.querySelector('.crumb')?.textContent).toContain(
      'Dashboard / Resumen'
    );
  });

  it('debe redirigir al portal si la sección no existe', () => {
    params$.next(convertToParamMap({ section: 'nada', item: 'nada' }));
    fixture.detectChanges();

    expect(navigateSpy).toHaveBeenCalledWith('/portal');
    expect(element.querySelector('.page-card')).toBeNull();
  });

  it('debe redirigir al portal si la subopción no existe', () => {
    params$.next(
      convertToParamMap({ section: 'revenue', item: 'inexistente' })
    );
    fixture.detectChanges();

    expect(navigateSpy).toHaveBeenCalledWith('/portal');
  });
});