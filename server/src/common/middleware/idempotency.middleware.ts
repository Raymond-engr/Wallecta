import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { logger } from '../../config/logger';
import { prisma } from '../../config/prisma';
import { Prisma, type IdempotencyKey } from '../../generated/prisma/client';
import { AppError } from '../errors';
import { decrypt, encrypt, sha256 } from '../utils/crypto';
import { getIdempotencyKey } from '../utils/idempotency';

const TTL_MS = 24 * 60 * 60 * 1000;
// A key still IN_PROGRESS after this long belongs to a process that died. A retry may take it over.
const TAKEOVER_AFTER_MS = 60 * 1000;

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

/**
 * `stamp` is the row's `updatedAt` as this request left it. Every later write is conditional on
 * it, so a request that was taken over cannot overwrite or release the new owner's claim.
 */
type Claim =
  { replay: IdempotencyKey } | { replay: null; id: string; stamp: Date };

/**
 * Takes the key, or says what already holds it. The INSERT is the lock: of two
 * concurrent first requests the database lets exactly one succeed, so there is no
 * read-then-write race. A key left IN_PROGRESS for 60 seconds is taken over with a
 * conditional update on `updatedAt`: of two retries that both saw it, one update
 * matches a row and the other matches none.
 */
async function claim(
  userId: string,
  key: string,
  route: string,
  requestHash: string
): Promise<Claim> {
  for (let round = 0; round < 3; round += 1) {
    try {
      const created = await prisma.idempotencyKey.create({
        data: {
          userId,
          key,
          route,
          requestHash,
          expiresAt: new Date(Date.now() + TTL_MS),
        },
      });
      return { replay: null, id: created.id, stamp: created.updatedAt };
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
    if (
      existing.status === 'IN_PROGRESS' &&
      Date.now() - existing.updatedAt.getTime() >= TAKEOVER_AFTER_MS
    ) {
      const stamp = new Date();
      const taken = await prisma.idempotencyKey.updateMany({
        where: {
          id: existing.id,
          status: 'IN_PROGRESS',
          updatedAt: existing.updatedAt,
        },
        data: { updatedAt: stamp },
      });
      if (taken.count === 1) return { replay: null, id: existing.id, stamp };
      continue; // another retry won: look again, it will see a fresh claim
    }
    throw new AppError('DUPLICATE_IDEMPOTENCY');
  }
  throw new AppError('DUPLICATE_IDEMPOTENCY');
}

type Mine = { id: string; status: 'IN_PROGRESS'; updatedAt: Date };

async function store(
  mine: Mine,
  statusCode: number,
  body: unknown,
  aad: string
): Promise<void> {
  const saved = await prisma.idempotencyKey.updateMany({
    where: mine,
    data: {
      status: 'COMPLETED',
      responseStatus: statusCode,
      responseBodyEncrypted: encrypt(JSON.stringify(body), aad),
    },
  });
  if (saved.count === 0)
    logger.warn('Idempotency key was taken over, response not stored');
}

/** A 5xx is never stored: dropping the row lets the retry run the handler again. */
async function release(mine: Mine): Promise<void> {
  await prisma.idempotencyKey.deleteMany({ where: mine });
}

/**
 * Makes a money route safe to retry (ARCHITECTURE section 8, decision D-17). Needs `requireAuth`;
 * place it last before the controller. The client sends `Idempotency-Key: <uuid>` and may repeat
 * the request with the same key:
 *
 * - same key, same request, finished: the stored response is replayed with `Idempotent-Replayed: true`;
 * - same key, still running: 409 DUPLICATE_IDEMPOTENCY;
 * - same key, different request: 409 IDEMPOTENCY_KEY_REUSED.
 *
 * `2xx` and `4xx` responses are stored. A `5xx` is not: the key is released, so a retry runs the
 * handler again. That is safe because the `Transaction` row carries the client's key, so the
 * retry lands on its own transaction and cannot charge or call the vendor twice. A key still
 * IN_PROGRESS after 60 seconds (the process died) can be taken over by one retry.
 * Keys are per user and live 24 hours. Responses are stored encrypted. Only JSON responses
 * are captured: use `sendSuccess` and `AppError`.
 */
export function idempotent(): RequestHandler {
  return async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const userId = req.auth?.userId;
    if (!userId) throw new AppError('UNAUTHORIZED');
    const key = getIdempotencyKey(req);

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

    const outcome = await claim(userId, key, route, requestHash);
    if (outcome.replay) {
      const body = decrypt(
        outcome.replay.responseBodyEncrypted ?? '',
        `${userId}:${key}`
      );
      res
        .status(outcome.replay.responseStatus ?? 200)
        .set('Idempotent-Replayed', 'true')
        .type('application/json')
        .send(body);
      return;
    }
    const { id, stamp } = outcome;
    const mine = { id, status: 'IN_PROGRESS' as const, updatedAt: stamp };

    // The answer is stored (or the key released) before it is sent, so an immediate retry
    // replays or runs again instead of seeing "still running".
    const send = res.json.bind(res);
    res.json = (body: unknown) => {
      const finish =
        res.statusCode >= 500
          ? release(mine)
          : store(mine, res.statusCode, body, `${userId}:${key}`);
      finish
        .catch((error: unknown) => {
          // The key stays IN_PROGRESS. A retry gets 409 until it is 60 seconds old, then may
          // take it over; the Transaction row keeps that retry from paying twice.
          logger.error('Could not finish idempotent request', {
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
