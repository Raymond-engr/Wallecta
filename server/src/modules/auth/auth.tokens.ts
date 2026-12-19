import type { Request, Response } from 'express';
import { AppError } from '../../common/errors';
import { signAccessToken } from '../../common/utils/jwt';
import { cookieOptions } from '../../common/utils/security-config';
import { env } from '../../config/env';
import type { Role } from '../../generated/prisma/client';
import { REFRESH_COOKIE, REFRESH_COOKIE_PATH } from './auth.constants';
import { deviceIdSchema } from './auth.schema';
import type { Surface } from './auth.sessions';

/** Mobile gets the refresh token in the body; every web surface gets an HttpOnly cookie. */
export const surfaceOf = (req: Request): Surface =>
  req.header('x-app-surface') === 'mobile' ? 'mobile' : 'web';

/** `x-device-id`: a random id the client creates once and keeps. Absent is allowed; malformed is not. */
export function readDeviceId(req: Request): string | undefined {
  const raw = req.header('x-device-id');
  if (raw === undefined) return undefined;
  const parsed = deviceIdSchema.safeParse(raw);
  if (!parsed.success)
    throw new AppError('VALIDATION_ERROR', 'The device id is not valid', [
      {
        field: 'x-device-id',
        message: 'Use 8 to 128 letters, numbers, dots, dashes or underscores',
      },
    ]);
  return parsed.data;
}

const cookieAttributes = () =>
  cookieOptions({
    maxAgeMs: env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
    path: REFRESH_COOKIE_PATH,
  });

export type TokenPair = {
  userId: string;
  role: Role;
  sessionId: string;
  refreshToken: string;
};

export type TokenBody = {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  refreshToken?: string;
};

/** Signs the access token and hands out the refresh token the way the surface expects. */
export function writeTokens(
  req: Request,
  res: Response,
  pair: TokenPair
): TokenBody {
  const body: TokenBody = {
    accessToken: signAccessToken({
      sub: pair.userId,
      role: pair.role,
      sid: pair.sessionId,
    }),
    tokenType: 'Bearer',
    expiresIn: env.ACCESS_TOKEN_TTL_SECONDS,
  };
  if (surfaceOf(req) === 'mobile') body.refreshToken = pair.refreshToken;
  else res.cookie(REFRESH_COOKIE, pair.refreshToken, cookieAttributes());
  return body;
}

export function clearRefreshCookie(res: Response): void {
  const { maxAge: _maxAge, ...attributes } = cookieAttributes();
  res.clearCookie(REFRESH_COOKIE, attributes);
}

/** Web: the cookie. Mobile: the body. A mobile client never gets a cookie, so one is never read for it. */
export function presentedRefreshToken(
  req: Request,
  bodyToken: string | undefined
): string | undefined {
  if (surfaceOf(req) === 'mobile') return bodyToken;
  const cookies = req.cookies as Record<string, string | undefined> | undefined;
  return cookies?.[REFRESH_COOKIE];
}
