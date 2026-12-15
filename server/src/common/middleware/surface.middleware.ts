import type { NextFunction, Request, Response } from 'express';
import { env } from '../../config/env';
import { AppError } from '../errors';
import { normalizeOrigin } from '../utils/origins';

/**
 * Allows only `X-App-Surface: web_main`, and, when the browser sends an Origin, only
 * the main web origin. An allowlist: a missing header is refused. This is store
 * compliance for crypto routes, not security, so it never replaces authentication.
 */
export function requireMainWeb(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const surface = req.header('x-app-surface');
  const origin = req.header('origin');
  const wrongOrigin =
    origin !== undefined &&
    normalizeOrigin(origin) !== normalizeOrigin(env.WEB_MAIN_ORIGIN);
  if (surface !== 'web_main' || wrongOrigin)
    throw new AppError('SURFACE_RESTRICTED');
  next();
}
