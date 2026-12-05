import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { LoginComponent } from './login.component';
import { AuthService } from '../../services/auth.service';
import { fail, ok } from '../../testing/api-response';

describe('LoginComponent', () => {
  let fixture: ComponentFixture<LoginComponent>;
  let component: LoginComponent;
  let element: HTMLElement;
  let http: HttpTestingController;

  const fill = (email: string, password: string): void => {
    const emailInput = element.querySelector<HTMLInputElement>(
      'input[type="email"]'
    )!;
    const passInput = element.querySelector<HTMLInputElement>(
      'input[autocomplete="new-password"]'
    )!;

    emailInput.value = email;
    emailInput.dispatchEvent(new Event('input'));

    passInput.value = password;
    passInput.dispatchEvent(new Event('input'));
  };

  // const LOGIN_DATA = {
  //   accessToken: 'abc',
  //   refreshToken: 'refresh',
  //   expiresAt: '2026-12-04T02:52:50Z'
  // };
  const LOGIN_DATA = {
    accessToken: 'abc',
    refreshToken: 'refresh',
    expiresAt: new Date(Date.now() + 3_600_000).toISOString()
  };

  const submit = (): void => {
    element
      .querySelector<HTMLFormElement>('form')!
      .dispatchEvent(new Event('submit', { cancelable: true }));
    fixture.detectChanges();
  };

  beforeEach(async () => {
    localStorage.clear();

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement as HTMLElement;
    http = TestBed.inject(HttpTestingController);

    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  afterEach(() => {
    TestBed.inject(AuthService).clearSession();
    http.verify();
    localStorage.clear();
  });

  it('debe girar la cabeza al enfocar la contraseña', () => {
    element
      .querySelector<HTMLInputElement>('input[type="password"]')!
      .dispatchEvent(new Event('focus'));
    fixture.detectChanges();

    expect(
      element.querySelector('.robot')!.classList.contains('is-turned')
    ).toBe(true);
  });

  it('debe sacudir el formulario y no llamar al servidor si faltan datos', () => {
    submit();

    expect(
      element.querySelector('.card')!.classList.contains('shake')
    ).toBe(true);
    http.expectNone('/api/v1/Auth/login');
  });

  it('debe sacudir el formulario si el correo no es válido', () => {
    fill('no-es-un-correo', 'clave');
    submit();

    expect(
      element.querySelector('.card')!.classList.contains('shake')
    ).toBe(true);
    http.expectNone('/api/v1/Auth/login');
  });

  it('debe enviar las credenciales al backend y mostrar el estado de carga', () => {
    fill('aldo@correo.com', 'clave-segura');
    submit();

    const req = http.expectOne('/api/v1/Auth/login');

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      email: 'aldo@correo.com',
      password: 'clave-segura'
    });
    expect(component.loading).toBe(true);
    expect(component.btnLabel).toBe('CHECKING...');

    //req.flush({ token: 'abc' });
    req.flush(ok(LOGIN_DATA));
  });

  it('debe guardar el token y terminar la carga si el inicio es correcto', () => {
    fill('aldo@correo.com', 'clave-segura');
    submit();

    http.expectOne('/api/v1/Auth/login').flush(ok(LOGIN_DATA));
    fixture.detectChanges();

    const auth = TestBed.inject(AuthService);

    expect(component.loading).toBe(false);
    expect(auth.isLoggedIn()).toBe(true);
    expect(auth.token).toBe('abc');
    expect(auth.email).toBe('aldo@correo.com');
    //expect(TestBed.inject(AuthService).isLoggedIn()).toBe(true);
  });

  it('debe mostrar un error si las credenciales son incorrectas', () => {
    fill('aldo@correo.com', 'mala-clave');
    submit();

    http
      .expectOne('/api/v1/Auth/login')
      .flush(
        { message: 'Unauthorized' },
        { status: 401, statusText: 'Unauthorized' }
      );
    fixture.detectChanges();

    expect(component.loading).toBe(false);
    expect(component.btnLabel).toBe('LOG ME IN');
    expect(component.bubbleText).toContain("Esas credenciales no me suenan.");
    expect(
      element.querySelector('.card')!.classList.contains('shake')
    ).toBe(true);
    expect(TestBed.inject(AuthService).isLoggedIn()).toBe(false);
  });

  it('debe avisar cuando no se puede conectar con el servidor', () => {
    fill('aldo@correo.com', 'clave-segura');
    submit();

    http.expectOne('/api/v1/Auth/login').error(new ProgressEvent('error'));
    fixture.detectChanges();

    expect(component.loading).toBe(false);
    expect(component.bubbleText).toContain("No puedo llegar al servidor. ¿Estará encendido?");
  });

  it('no debe enviar una segunda petición mientras se espera la respuesta', () => {
    fill('aldo@correo.com', 'clave-segura');
    submit();
    submit();

    const requests = http.match('/api/v1/Auth/login');

    expect(requests.length).toBe(1);

    //requests[0].flush({ token: 'abc' });
    requests[0].flush(ok(LOGIN_DATA));
  });
});