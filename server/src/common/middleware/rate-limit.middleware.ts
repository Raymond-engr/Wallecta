import type { RequestHandler } from 'express';
import { ipKeyGenerator, rateLimit as createLimiter } from 'express-rate-limit';
import { RedisStore, type RedisReply } from 'rate-limit-redis';
import { AppError } from '../errors';
import { redis } from '../../config/redis';
import { verifyAccessToken } from '../utils/jwt';

export type RateLimitOptions = {
  /** Names the bucket. Different names never share a counter (login, refresh, otp, money ...). */
  name: string;
  limit: number;
  windowSec: number;
  by: 'ip' | 'user';
};

/**
 * Counts requests in Redis, so the limit holds across API processes and restarts.
 * Over the limit answers 429 RATE_LIMITED, never 401: clients treat a 401 as an
 * expired token and start a refresh.
 *
 * The limiter runs before `requireAuth`, so `by: 'user'` reads the user id from the
 * token's verified signature itself and falls back to the IP when there is none.
 */
export function rateLimit({
  name,
  limit,
  windowSec,
  by,
}: RateLimitOptions): RequestHandler {
  return createLimiter({
    windowMs: windowSec * 1000,
    limit,
    identifier: name,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    store: new RedisStore({
      prefix: `rl:${name}:`,
      sendCommand: (command: string, ...args: string[]) =>
        redis.call(command, ...args) as Promise<RedisReply>,
    }),
    keyGenerator: (req) => {
      if (by === 'user') {
        const header = req.headers.authorization;
        if (header?.startsWith('Bearer ')) {
          try {
            return `user:${verifyAccessToken(header.slice(7).trim()).sub}`;
          } catch {
            // Not a valid token: count it against the IP below.
          }
        }
      }
      return `ip:${ipKeyGenerator(req.ip ?? '0.0.0.0')}`;
    },
    handler: (_req, _res, next) => next(new AppError('RATE_LIMITED')),
  });
}
