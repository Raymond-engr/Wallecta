import type { Request, RequestHandler } from 'express';
import type { z } from 'zod';
import { AppError, zodToDetails, type FieldError } from '../errors';
import type { ValidatedParts } from '../types/express';

export type ValidationSchemas = {
  body?: z.ZodType;
  query?: z.ZodType;
  params?: z.ZodType;
};

type Output<S, K extends keyof ValidationSchemas> =
  S extends Record<K, infer T extends z.ZodType> ? z.output<T> : undefined;

export type Validated<S extends ValidationSchemas> = {
  body: Output<S, 'body'>;
  query: Output<S, 'query'>;
  params: Output<S, 'params'>;
};

const PARTS = ['body', 'query', 'params'] as const;

/** Checks body, query and params. All problems come back together as VALIDATION_ERROR. */
export function validate(schemas: ValidationSchemas): RequestHandler {
  return (req, _res, next) => {
    const problems: FieldError[] = [];
    const parsed: ValidatedParts = {};
    for (const part of PARTS) {
      const schema = schemas[part];
      if (!schema) continue;
      // Express 5 gives no body when none was sent; let the schema report the missing fields.
      const result = schema.safeParse(
        part === 'body' ? (req.body ?? {}) : req[part]
      );
      if (result.success) parsed[part] = result.data;
      else problems.push(...zodToDetails(result.error));
    }
    if (problems.length > 0)
      throw new AppError('VALIDATION_ERROR', undefined, problems);
    req.validated = parsed;
    next();
  };
}

/** What `validate` produced, typed from the same schemas. Controllers use this, never `req.body`. */
export function getValidated<S extends ValidationSchemas>(
  req: Request,
  // Never read: it only lets TypeScript infer the result type from the same schemas.
  _schemas: S
): Validated<S> {
  if (!req.validated)
    throw new AppError(
      'INTERNAL_ERROR',
      'validate() did not run before this handler'
    );
  return req.validated as Validated<S>;
}
