import type { z } from 'zod';
import type { FieldError } from './AppError';

/** Zod 4 keeps problems in `issues` (there is no `errors`). */
export function zodToDetails(error: z.ZodError): FieldError[] {
  return error.issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.map(String).join('.') : '_',
    message: issue.message,
  }));
}
