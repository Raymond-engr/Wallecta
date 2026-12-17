import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../../config/env';
import { Role } from '../../generated/prisma/client';
import { AppError } from '../errors';

const ISSUER = 'wallecta-api';

export type AccessTokenClaims = { sub: string; role: Role; sid: string };

const claimsSchema = z.object({
  sub: z.uuid(),
  role: z.enum(Role),
  sid: z.string().min(1),
});

export function signAccessToken(claims: AccessTokenClaims): string {
  return jwt.sign(
    { role: claims.role, sid: claims.sid },
    env.JWT_ACCESS_SECRET,
    {
      algorithm: 'HS256',
      subject: claims.sub,
      issuer: ISSUER,
      expiresIn: env.ACCESS_TOKEN_TTL_SECONDS,
    }
  );
}

/** Throws UNAUTHORIZED for anything wrong: expired, forged, wrong algorithm or odd claims. */
export function verifyAccessToken(token: string): AccessTokenClaims {
  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET, {
      algorithms: ['HS256'],
      issuer: ISSUER,
    });
    return claimsSchema.parse(payload);
  } catch {
    throw new AppError(
      'UNAUTHORIZED',
      'Your session has expired. Sign in again'
    );
  }
}
