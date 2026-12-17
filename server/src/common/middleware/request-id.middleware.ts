import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { logger } from '../../config/logger';

const SAFE_ID = /^[A-Za-z0-9._-]{8,64}$/;

/** Keeps a sane `x-request-id` from the caller (or makes one) and returns it in the response header. */
export function requestId(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const incoming = req.header('x-request-id');
  req.requestId = incoming && SAFE_ID.test(incoming) ? incoming : randomUUID();
  res.setHeader('X-Request-Id', req.requestId);
  next();
}

/** One log line per request, written when it ends. Never logs bodies, headers or the query string. */
export function requestLogger(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const started = process.hrtime.bigint();
  res.on('finish', () => {
    const path = req.originalUrl.split('?')[0];
    logger.log(path === '/health' ? 'debug' : 'info', 'request', {
      requestId: req.requestId,
      method: req.method,
      path,
      status: res.statusCode,
      durationMs: Number((process.hrtime.bigint() - started) / 1_000_000n),
      userId: req.auth?.userId,
      ip: req.ip,
    });
  });
  next();
}
