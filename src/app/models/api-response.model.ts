export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  errors: string[];
  timestamp: string;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly errors: string[] = [],
    readonly status?: number
  ) {
    super(message);
    this.name = 'ApiError';
  }
}