import { ERROR_CODES, type ErrorCode } from './codes';

export type FieldError = { field: string; message: string };

/**
 * The only error type the API throws on purpose. `details` maps to form fields;
 * `data` carries extra machine-readable values (for example remainingAttempts)
 * and is returned as `error.data`.
 */
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly details?: FieldError[];
  readonly data?: Record<string, unknown>;

  constructor(
    code: ErrorCode,
    message?: string,
    details?: FieldError[],
    data?: Record<string, unknown>
  ) {
    super(message ?? ERROR_CODES[code].message);
    this.name = 'AppError';
    this.code = code;
    this.status = ERROR_CODES[code].status;
    if (details) this.details = details;
    if (data) this.data = data;
    Error.captureStackTrace(this, AppError);
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}
