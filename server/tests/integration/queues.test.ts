import type { Job } from 'bullmq';
import { randomUUID } from 'node:crypto';
import { afterAll, expect, it } from 'vitest';
import {
  enqueue,
  enqueueNotification,
  closeQueues,
  createWorker,
  getQueue,
  scheduleRecurring,
} from '../../src/queues';
import { disconnectRedis } from '../../src/config/redis';
import { describeIntegration } from '../helpers/infra';

afterAll(async () => {
  await closeQueues();
  await disconnectRedis();
});

const done = (fn: (job: Job) => void) => (job: Job) => {
  fn(job);
  return Promise.resolve();
};

const until = async (check: () => Promise<boolean> | boolean, ms = 5000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await check()) return;
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error('Timed out waiting for condition');
};

describeIntegration('queues', () => {
  it('runs a job on the worker that has its handler', async () => {
    const queue = `t-${randomUUID()}`;
    const seen: unknown[] = [];
    createWorker(queue, { greet: done((job) => seen.push(job.data)) });
    await enqueue(queue, 'greet', { userId: 'u1' });
    await until(() => seen.length === 1);
    expect(seen[0]).toEqual({ userId: 'u1' });
  });

  it('lets two modules serve one queue through a single worker', async () => {
    const queue = `t-${randomUUID()}`;
    const ran: string[] = [];
    const first = createWorker(queue, { a: done(() => ran.push('a')) });
    const second = createWorker(queue, { b: done(() => ran.push('b')) });
    expect(second).toBe(first);
    await enqueue(queue, 'b', {});
    await enqueue(queue, 'a', {});
    await until(() => ran.length === 2);
    expect(ran.sort()).toEqual(['a', 'b']);
  });

  it('refuses a different handler for a job name that is already served', () => {
    const queue = `t-${randomUUID()}`;
    createWorker(queue, { a: done(() => undefined) });
    expect(() => createWorker(queue, { a: done(() => undefined) })).toThrow(
      /already has a different handler/
    );
  });

  it('fails a job with no handler once, without retrying it', async () => {
    const queue = `t-${randomUUID()}`;
    createWorker(queue, {});
    const job = await enqueue(queue, 'unknown-job', {});
    await until(
      async () =>
        (await getQueue(queue).getJob(job.id!))?.failedReason !== undefined
    );
    const stored = await getQueue(queue).getJob(job.id!);
    expect(stored?.attemptsMade).toBe(1);
    expect(stored?.failedReason).toMatch(/No handler/);
  });

  it('retries a failing handler and then succeeds', async () => {
    const queue = `t-${randomUUID()}`;
    let calls = 0;
    createWorker(queue, {
      flaky: () => {
        calls += 1;
        return calls < 2
          ? Promise.reject(new Error('first try fails'))
          : Promise.resolve();
      },
    });
    await enqueue(
      queue,
      'flaky',
      {},
      { backoff: { type: 'fixed', delay: 50 } }
    );
    await until(() => calls === 2);
  });

  it('ignores a second job with the same deterministic id', async () => {
    const queue = `t-${randomUUID()}`;
    await enqueue(queue, 'x', { n: 1 }, { jobId: 'order-1' });
    await enqueue(queue, 'x', { n: 2 }, { jobId: 'order-1' });
    expect(await getQueue(queue).getWaitingCount()).toBe(1);
  });

  it('rejects a job id with a colon and a payload with a secret', async () => {
    await expect(enqueue('t-any', 'x', {}, { jobId: 'a:b' })).rejects.toThrow(
      /cannot contain/
    );
    await expect(enqueue('t-any', 'x', { pin: '1234' })).rejects.toThrow(
      /ids only/
    );
  });

  it('creates a recurring job once, however many times it is scheduled', async () => {
    const queue = `t-${randomUUID()}`;
    await scheduleRecurring(
      queue,
      'sweep-2m',
      { every: 120_000 },
      { name: 'sweep' }
    );
    await scheduleRecurring(
      queue,
      'sweep-2m',
      { every: 120_000 },
      { name: 'sweep' }
    );
    const schedulers = await getQueue(queue).getJobSchedulers();
    expect(schedulers).toHaveLength(1);
    expect(schedulers[0]?.name).toBe('sweep');
  });

  it('puts a notification on the notifications queue', async () => {
    const job = await enqueueNotification({
      userId: randomUUID(),
      type: 'PIN_LOCKED',
      title: 't',
      body: 'b',
    });
    expect(job.name).toBe('send');
    expect(job.queueName).toBe('notifications');
  });
});
