import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom, of, throwError } from 'rxjs';

import { ApiError } from '../models/api-response.model';
import { fail, ok } from '../testing/api-response';
import { unwrap } from './api-response';

describe('unwrap', () => {
  it('debe entregar solo data cuando success es true', async () => {
    const data = await firstValueFrom(
      of(ok({ id: 1 })).pipe(unwrap<{ id: number }>())
    );

    expect(data).toEqual({ id: 1 });
  });

  it('debe lanzar ApiError cuando success es false', async () => {
    const error = await firstValueFrom(
      of(fail('Algo salió mal', ['detalle'])).pipe(unwrap<null>())
    ).catch(e => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error.message).toBe('Algo salió mal');
    expect(error.errors).toEqual(['detalle']);
  });

  it('debe convertir un error HTTP con envoltorio en ApiError', async () => {
    const source = throwError(
      () =>
        new HttpErrorResponse({
          status: 401,
          error: fail('Credenciales inválidas', ['email'])
        })
    );

    const error = await firstValueFrom(source.pipe(unwrap<null>())).catch(
      e => e
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(error.message).toBe('Credenciales inválidas');
    expect(error.errors).toEqual(['email']);
    expect(error.status).toBe(401);
  });

  it('debe avisar cuando no hay conexión con el servidor', async () => {
    const source = throwError(
      () => new HttpErrorResponse({ status: 0, error: new ProgressEvent('error') })
    );

    const error = await firstValueFrom(source.pipe(unwrap<null>())).catch(
      e => e
    );

    expect(error.message).toBe('No hay conexión con el servidor.');
    expect(error.status).toBe(0);
  });

  it('debe usar un mensaje genérico si el cuerpo no es un envoltorio', async () => {
    const source = throwError(
      () => new HttpErrorResponse({ status: 500, error: 'Internal Server Error' })
    );

    const error = await firstValueFrom(source.pipe(unwrap<null>())).catch(
      e => e
    );

    expect(error.message).toBe('No se pudo completar la solicitud.');
    expect(error.status).toBe(500);
  });
});