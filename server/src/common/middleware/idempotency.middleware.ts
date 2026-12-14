import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { logger } from '../../config/logger';
import { prisma } from '../../config/prisma';
import { Prisma, type IdempotencyKey } from '../../generated/prisma/client';
import { AppError } from '../errors';
import { decrypt, encrypt, sha256 } from '../utils/crypto';

const TTL_MS = 24 * 60 * 60 * 1000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.entries(value)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`)
      .join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

const isUniqueViolation = (error: unknown) =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  error.code === 'P2002';

type Claim = { replay: IdempotencyKey } | { replay: null };

/**
 * Takes the key, or says what already holds it. The INSERT is the lock: of two
 * concurrent first requests the database lets exactly one succeed, so there is no
 * read-then-write race.
 */
async function claim(
  userId: string,
  key: string,
  route: string,
  requestHash: string
): Promise<Claim> {
  for (let round = 0; round < 2; round += 1) {
    try {
      await prisma.idempotencyKey.create({
        data: {
          userId,
          key,
          route,
          requestHash,
          expiresAt: new Date(Date.now() + TTL_MS),
        },
      });
      return { replay: null };
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
    }
    const existing = await prisma.idempotencyKey.findUnique({
      where: { userId_key: { userId, key } },
    });
    if (!existing) continue;
    if (existing.expiresAt < new Date()) {
      await prisma.idempotencyKey.deleteMany({
        where: { id: existing.id, expiresAt: { lt: new Date() } },
      });
      continue;
    }
    if (existing.requestHash !== requestHash)
      throw new AppError('IDEMPOTENCY_KEY_REUSED');
    if (
      existing.status === 'COMPLETED' &&
      existing.responseStatus !== null &&
      existing.responseBodyEncrypted !== null
    ) {
      return { replay: existing };
    }
    throw new AppError('DUPLICATE_IDEMPOTENCY');
  }
  throw new AppError('DUPLICATE_IDEMPOTENCY');
}

/**
 * Makes a money route safe to retry (ARCHITECTURE section 8). Needs `requireAuth`; place it last
 * before the controller. The client sends `Idempotency-Key: <uuid>` and may repeat the
 * request with the same key:
 *
 * - same key, same request, finished: the stored response is replayed with `Idempotent-Replayed: true`;
 * - same key, still running: 409 DUPLICATE_IDEMPOTENCY;
 * - same key, different request: 409 IDEMPOTENCY_KEY_REUSED.
 *
 * Every response the handler gives is stored, errors included, because after an
 * error the outcome of a money action may be unknown. To try again, send a new key.
 * Keys are per user and live 24 hours. Responses are stored encrypted.
 */
export function idempotent(): RequestHandler {
  return async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const userId = req.auth?.userId;
    if (!userId) throw new AppError('UNAUTHORIZED');
    const key = req.header('idempotency-key');
    if (!key) throw new AppError('IDEMPOTENCY_KEY_REQUIRED');
    if (!UUID.test(key))
      throw new AppError(
        'IDEMPOTENCY_KEY_REQUIRED',
        'The Idempotency-Key must be a UUID'
      );

    const path = req.originalUrl.split('?')[0] ?? '';
    const route = `${req.method} ${req.baseUrl}${req.route ? String((req.route as { path: unknown }).path) : req.path}`;
    const requestHash = sha256(
      canonical({
        method: req.method,
        path,
        query: req.query,
        body: (req.body as unknown) ?? null,
      })
    );

    const { replay } = await claim(userId, key, route, requestHash);
    if (replay) {
      const body = decrypt(
        replay.responseBodyEncrypted ?? '',
        `${userId}:${key}`
      );
      res
        .status(replay.responseStatus ?? 200)
        .set('Idempotent-Replayed', 'true')
        .type('application/json')
        .send(body);
      return;
    }

    // Store the answer before sending it, so an immediate retry replays instead of seeing "still running".
    const send = res.json.bind(res);
    res.json = (body: unknown) => {
      prisma.idempotencyKey
        .update({
          where: { userId_key: { userId, key } },
          data: {
            status: 'COMPLETED',
            responseStatus: res.statusCode,
            responseBodyEncrypted: encrypt(
              JSON.stringify(body),
              `${userId}:${key}`
            ),
          },
        })
        .catch((error: unknown) => {
          // The key stays IN_PROGRESS: retries get 409, never a second payment.
          logger.error('Could not store idempotent response', {
            userId,
            route,
            message: error instanceof Error ? error.message : 'unknown',
          });
        })
        .finally(() => send(body));
      return res;
    };
    next();
  };
}
