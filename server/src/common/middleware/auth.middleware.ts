import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors';
import { authenticateAccessToken } from '../utils/auth-context';

/**
 * Needs `Authorization: Bearer <access token>`. Sets `req.auth`. Fails with 401 for
 * a missing, bad, expired or revoked token and for a deleted user, and with
 * 403 ACCOUNT_SUSPENDED for a suspended one. (The auth module must only issue tokens
 * after the email is verified.)
 */
export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer '))
    throw new AppError('UNAUTHORIZED', 'Sign in to continue');
  req.auth = await authenticateAccessToken(header.slice(7).trim());
  next();
}
