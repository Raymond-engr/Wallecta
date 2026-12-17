import type { Server as HttpServer } from 'node:http';
import { createAdapter } from '@socket.io/redis-adapter';
import { Emitter } from '@socket.io/redis-emitter';
import type { Redis } from 'ioredis';
import { Server } from 'socket.io';
import { allowedOrigins } from '../common/utils/origins';
import { authenticateAccessToken } from '../common/utils/auth-context';
import { logger } from '../config/logger';
import { createRedisConnection, redis } from '../config/redis';

export type SocketEvent =
  'wallet:updated' | 'transaction:updated' | 'notification:new' | 'card:otp';

type SocketData = { userId: string; sessionId: string };
const dataOf = (socket: { data: unknown }) => socket.data as SocketData;

const SESSION_CHECK_MS = 5 * 60 * 1000;

let io: Server | undefined;
let emitter: Emitter | undefined;
const connections: Redis[] = [];

const room = (userId: string) => `user:${userId}`;

function tokenFrom(handshake: {
  auth: Record<string, unknown>;
  headers: Record<string, unknown>;
}): string | undefined {
  const fromAuth = handshake.auth.token;
  if (typeof fromAuth === 'string') return fromAuth;
  const header = handshake.headers.authorization;
  return typeof header === 'string' && header.startsWith('Bearer ')
    ? header.slice(7)
    : undefined;
}

/**
 * Starts socket.io on the HTTP server with the Redis adapter, so it also works
 * behind several API processes. A client must present the access token in the
 * handshake (`auth: { token }`); it then joins its own room `user:<id>` and no other.
 */
export function initSockets(httpServer: HttpServer): Server {
  const pub = createRedisConnection();
  const sub = pub.duplicate();
  connections.push(pub, sub);

  io = new Server(httpServer, {
    cors: { origin: allowedOrigins(), credentials: true },
    adapter: createAdapter(pub, sub),
  });

  io.use((socket, next) => {
    const token = tokenFrom(socket.handshake);
    if (!token) return next(new Error('unauthorized'));
    authenticateAccessToken(token)
      .then((auth) => {
        socket.data = {
          userId: auth.userId,
          sessionId: auth.sessionId,
        } satisfies SocketData;
        next();
      })
      .catch(() => next(new Error('unauthorized')));
  });

  io.on('connection', (socket) => {
    void socket.join(room(dataOf(socket).userId));
    // A logout elsewhere ends the session; do not keep its socket open.
    const timer = setInterval(() => {
      redis
        .exists(`session:${dataOf(socket).sessionId}`)
        .then((live) => {
          if (!live) socket.disconnect(true);
        })
        .catch((error: Error) =>
          logger.warn('Socket session check failed', { message: error.message })
        );
    }, SESSION_CHECK_MS);
    timer.unref();
    socket.on('disconnect', () => clearInterval(timer));
  });

  return io;
}

/**
 * Sends an event to every open connection of one user. Works in the API process
 * and in the worker (which has no socket server) through the Redis emitter. It is
 * best effort: the database is the truth, so a failure here is logged, not thrown.
 */
export function emitToUser(
  userId: string,
  event: SocketEvent,
  payload: unknown
): void {
  try {
    if (io) {
      io.to(room(userId)).emit(event, payload);
      return;
    }
    if (!emitter) {
      const connection = createRedisConnection();
      connections.push(connection);
      emitter = new Emitter(connection);
    }
    emitter.to(room(userId)).emit(event, payload);
  } catch (error) {
    logger.warn('Socket emit failed', {
      event,
      message: error instanceof Error ? error.message : 'unknown',
    });
  }
}

export async function closeSockets(): Promise<void> {
  if (io) await io.close();
  io = undefined;
  emitter = undefined;
  await Promise.all(
    connections.map((c) => c.quit().catch(() => c.disconnect()))
  );
  connections.length = 0;
}
