import { HttpErrorResponse } from '@angular/common/http';
import { OperatorFunction, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

import { ApiError, ApiResponse } from '../models/api-response.model';

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }

  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return new ApiError('No hay conexión con el servidor.', [], 0);
    }

    const body = error.error;
    const isEnvelope = body !== null && typeof body === 'object';

    return new ApiError(
      (isEnvelope && body.message) || 'No se pudo completar la solicitud.',
      (isEnvelope && Array.isArray(body.errors) && body.errors) || [],
      error.status
    );
  }

  return new ApiError('Ocurrió un error inesperado.');
}

export function unwrap<T>(): OperatorFunction<ApiResponse<T>, T> {
  return source =>
    source.pipe(
      map(response => {
        if (!response.success) {
          throw new ApiError(response.message, response.errors);
        }

        return response.data;
      }),
      catchError(error => throwError(() => toApiError(error)))
    );
}