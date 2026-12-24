import type { CookieOptions } from 'express';
import type { CorsOptions } from 'cors';
import type { HelmetOptions } from 'helmet';
import { env } from '../../config/env';
import { isAllowedOrigin } from './origins';

/**
 * Browsers may call the API only from the listed origins. A request from any other origin
 * gets no CORS headers, so the browser blocks the answer. There is no wildcard: with
 * credentials it would be unsafe. Calls with no Origin (mobile app, vendors, curl) pass.
 */
export const corsOptions: CorsOptions = {
  origin: (origin, callback) =>
    callback(null, origin === undefined || isAllowedOrigin(origin)),
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  credentials: true,
  optionsSuccessStatus: 204,
  allowedHeaders: [
    'Authorization',
    'Content-Type',
    'X-App-Surface',
    'X-Transaction-Pin',
    'Idempotency-Key',
    'X-Otp-Code',
    'X-Device-Id',
    'X-Request-Id',
  ],
  exposedHeaders: [
    'X-Request-Id',
    'Idempotent-Replayed',
    'Retry-After',
    'RateLimit',
    'RateLimit-Policy',
  ],
  maxAge: 600,
};

/** The API serves JSON only, so the page policy is "nothing may load or frame this". */
export const helmetOptions: HelmetOptions = {
  contentSecurityPolicy: {
    directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] },
  },
  referrerPolicy: { policy: 'no-referrer' },
  hsts: { maxAge: 31_536_000, includeSubDomains: true, preload: true },
  frameguard: { action: 'deny' },
  crossOriginResourcePolicy: { policy: 'same-site' },
};

/**
 * For the refresh token cookie (web): HttpOnly, Secure outside development, SameSite=Lax, and
 * host-only unless COOKIE_DOMAIN is set. The auth module sets `path` and `maxAgeMs`.
 */
export function cookieOptions(options: {
  maxAgeMs: number;
  path?: string;
}): CookieOptions {
  return {
    httpOnly: true,
    secure: env.NODE_ENV !== 'development' && env.NODE_ENV !== 'test',
    sameSite: 'lax',
    path: options.path ?? '/',
    maxAge: options.maxAgeMs,
    ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
  };
}
