import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { logger } from '../../config/logger';
import { Prisma } from '../../generated/prisma/client';
import { AppError, isAppError, zodToDetails } from '../errors';

type BodyParserError = { type: string; status?: number };

function isBodyParserError(error: unknown): error is BodyParserError {
  return (
    typeof error === 'object' &&
    error !== null &&
    'type' in error &&
    typeof error.type === 'string' &&
    /^(entity|encoding|charset|request|stream|parameters)\./.test(error.type)
  );
}

function bodyMessage(type: string): string {
  if (type === 'entity.parse.failed')
    return 'The request body is not valid JSON';
  if (type === 'entity.too.large') return 'The request body is too large';
  return 'The request body could not be read';
}

/** Turns anything thrown into the API's error shape. Unknown errors never leak detail. */
export function toAppError(error: unknown): AppError {
  if (isAppError(error)) return error;
  if (error instanceof ZodError)
    return new AppError('VALIDATION_ERROR', undefined, zodToDetails(error));
  if (isBodyParserError(error))
    return new AppError('VALIDATION_ERROR', bodyMessage(error.type));
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002')
      return new AppError('CONFLICT', 'This record already exists');
    if (error.code === 'P2025') return new AppError('NOT_FOUND');
  }
  return new AppError('INTERNAL_ERROR');
}

export function errorHandler(
  error: unknown,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (res.headersSent) {
    next(error);
    return;
  }
  const appError = toAppError(error);
  const known = error === appError || appError.code !== 'INTERNAL_ERROR';
  if (!known || appError.status >= 500) {
    logger.error('Request failed', {
      requestId: req.requestId,
      method: req.method,
      path: req.originalUrl.split('?')[0],
      code: appError.code,
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
  }
  res.status(appError.status).json({
    success: false,
    message: appError.message,
    error: {
      code: appError.code,
      ...(appError.details && { details: appError.details }),
      ...(appError.data && { data: appError.data }),
    },
  });
}
