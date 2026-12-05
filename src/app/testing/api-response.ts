import { ApiResponse } from '../models/api-response.model';

export const ok = <T>(
  data: T,
  message = 'Operación realizada correctamente'
): ApiResponse<T> => ({
  success: true,
  message,
  data,
  errors: [],
  timestamp: new Date().toISOString()
});

export const fail = (
  message: string,
  errors: string[] = []
): ApiResponse<null> => ({
  success: false,
  message,
  data: null,
  errors,
  timestamp: new Date().toISOString()
});