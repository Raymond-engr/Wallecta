import { Queue, type JobsOptions, type RepeatOptions } from 'bullmq';
import type { Redis } from 'ioredis';
import { AppError } from '../common/errors';
import { createRedisConnection } from '../config/redis';

const DEFAULT_JOB_OPTIONS: JobsOptions = {
  attempts: 5,
  backoff: { type: 'exponential', delay: 1000 },
  removeOnComplete: { age: 60 * 60, count: 1000 },
  removeOnFail: { age: 7 * 24 * 60 * 60, count: 5000 },
};

// Jobs carry ids only. A payload with a key like this is a bug, so it is refused.
const FORBIDDEN_KEY =
  /password|passcode|^pin$|otp|token|secret|cvv|^pan$|^nin$|^bvn$|authorization|cookie/i;

const queues = new Map<string, Queue>();
const connections: Redis[] = [];

/** Every Redis client a queue or worker uses is tracked here so shutdown can close them. */
export function trackConnection(): Redis {
  const connection = createRedisConnection();
  connections.push(connection);
  return connection;
}

export function assertSafePayload(
  value: unknown,
  path = 'data',
  depth = 0
): void {
  if (depth > 5 || value === null || typeof value !== 'object') return;
  for (const [key, child] of Object.entries(value)) {
    if (FORBIDDEN_KEY.test(key)) {
      throw new AppError(
        'INTERNAL_ERROR',
        `Job payload must hold ids only, found "${path}.${key}"`
      );
    }
    assertSafePayload(child, `${path}.${key}`, depth + 1);
  }
}

function assertJobId(jobId: string | undefined): void {
  // BullMQ rejects ":" in a custom id; failing here gives a clearer message.
  if (jobId !== undefined && jobId.includes(':')) {
    throw new AppError(
      'INTERNAL_ERROR',
      'A job id cannot contain ":". Use "-" to separate parts'
    );
  }
}

export function getQueue(name: string): Queue {
  let queue = queues.get(name);
  if (!queue) {
    queue = new Queue(name, {
      connection: trackConnection(),
      defaultJobOptions: DEFAULT_JOB_OPTIONS,
    });
    queues.set(name, queue);
  }
  return queue;
}

/** Adds a job. Give a deterministic `jobId` (parts joined by "-") wherever duplicates matter. */
export async function enqueue(
  queue: string,
  job: string,
  data: object,
  opts?: JobsOptions
) {
  assertSafePayload(data);
  assertJobId(opts?.jobId);
  return getQueue(queue).add(job, data, opts);
}

/** Creates or updates a repeating job. Safe to call on every boot. */
export async function scheduleRecurring(
  queue: string,
  id: string,
  repeat: Omit<RepeatOptions, 'key'>,
  job: { name: string; data?: object }
): Promise<void> {
  assertSafePayload(job.data);
  await getQueue(queue).upsertJobScheduler(id, repeat, {
    name: job.name,
    data: job.data ?? {},
  });
}

export async function closeQueueHandles(): Promise<void> {
  await Promise.all([...queues.values()].map((queue) => queue.close()));
  queues.clear();
}

export async function closeTrackedConnections(): Promise<void> {
  await Promise.all(
    connections.map((c) => c.quit().catch(() => c.disconnect()))
  );
  connections.length = 0;
}
