import type { RequestHandler } from 'express';
import type { Role } from '../../generated/prisma/client';
import { AppError } from '../errors';

/** After `requireAuth`. SUPER_ADMIN has full access (PRD 7), so it always passes. */
export function requireRole(...roles: Role[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.auth) throw new AppError('UNAUTHORIZED');
    if (req.auth.role !== 'SUPER_ADMIN' && !roles.includes(req.auth.role))
      throw new AppError('FORBIDDEN');
    next();
  };
}
