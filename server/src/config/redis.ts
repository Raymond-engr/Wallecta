import { Redis } from 'ioredis';
import { env } from './env';
import { logger } from './logger';

const ERROR_LOG_INTERVAL_MS = 10_000;

// A dead Redis makes ioredis emit one error per reconnect attempt: log the
// first, then at most one every ten seconds.
function logErrors(client: Redis, name: string): Redis {
  let lastLoggedAt = 0;
  client.on('error', (error: Error) => {
    const now = Date.now();
    if (now - lastLoggedAt < ERROR_LOG_INTERVAL_MS) return;
    lastLoggedAt = now;
    logger.error('Redis error', { client: name, message: error.message });
  });
  return client;
}

/** Shared client for sessions, rate limits, OTPs and caches. */
export const redis = logErrors(new Redis(env.REDIS_URL), 'shared');

/**
 * A new connection for BullMQ and socket.io, which need their own clients.
 * BullMQ requires `maxRetriesPerRequest: null`. The caller closes it.
 */
export function createRedisConnection(): Redis {
  return logErrors(
    new Redis(env.REDIS_URL, { maxRetriesPerRequest: null }),
    'dedicated'
  );
}

const DISCONNECT_TIMEOUT_MS = 2_000;

/** Closes the shared client and returns once the socket is really closed. */
export async function disconnectRedis(): Promise<void> {
  if (redis.status === 'end') return;
  let timer: NodeJS.Timeout | undefined;
  const closed = new Promise<void>((resolve) => {
    redis.once('end', () => resolve());
    timer = setTimeout(resolve, DISCONNECT_TIMEOUT_MS);
  });
  try {
    await redis.quit();
  } catch {
    redis.disconnect();
  }
  await closed;
  clearTimeout(timer);
}
