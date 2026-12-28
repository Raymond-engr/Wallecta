import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import type { WebhookEvent } from '../../src/generated/prisma/client';

vi.mock('../../src/common/utils/telegram', () => ({
  alertOps: vi.fn().mockResolvedValue(undefined),
}));

import { disconnectPrisma, prisma } from '../../src/config/prisma';
import { disconnectRedis } from '../../src/config/redis';
import {
  setWebhookHandlerSource,
  sweepWebhookEvents,
  webhooksModule,
} from '../../src/modules/webhooks';
import { closeQueues, enqueue, JOBS, QUEUES } from '../../src/queues';
import { truncateAll } from '../helpers/factories';
import { describeIntegration } from '../helpers/infra';

const HOUR = 60 * 60 * 1000;
const handled: string[] = [];

setWebhookHandlerSource(() => [
  {
    provider: 'PAYSTACK',
    handle: (event: WebhookEvent) => {
      handled.push(event.id);
      return Promise.resolve('handled' as const);
    },
  },
]);

const stored = (attempts: number, quietMs: number, ageMs = quietMs) =>
  prisma.webhookEvent.create({
    data: {
      provider: 'PAYSTACK',
      eventId: `charge.success:${randomUUID()}`,
      eventType: 'charge.success',
      payload: {},
      status: 'FAILED',
      attempts,
      createdAt: new Date(Date.now() - ageMs),
      updatedAt: new Date(Date.now() - quietMs),
    },
  });
const statusOf = async (id: string) =>
  (await prisma.webhookEvent.findUniqueOrThrow({ where: { id } })).status;
const processed = (id: string) =>
  vi.waitFor(async () => expect(await statusOf(id)).toBe('PROCESSED'), {
    timeout: 8_000,
  });

let stop: () => Promise<unknown> = () => Promise.resolve();
beforeAll(async () => {
  await truncateAll();
  const workers = webhooksModule.startWorkers?.() ?? [];
  stop = () => Promise.all(workers.map((w) => w.close()));
});
afterAll(async () => {
  await stop();
  await truncateAll();
  await closeQueues();
  await disconnectPrisma();
  await disconnectRedis();
});

describeIntegration('webhook events that outlast one job', () => {
  it('is tried again after its job used up every attempt', async () => {
    const row = await stored(5, 2 * HOUR);
    await sweepWebhookEvents();
    await processed(row.id);
  });

  it('waits an hour between rounds, and stops after 72 hours', async () => {
    const resting = await stored(5, HOUR / 2);
    const expired = await stored(5, 2 * HOUR, 73 * HOUR);
    await sweepWebhookEvents();
    await new Promise((resolve) => setTimeout(resolve, 500));
    expect(handled).not.toContain(resting.id);
    expect(handled).not.toContain(expired.id);
  });

  it('is not blocked by its own failed job, which Redis keeps for days', async () => {
    const row = await stored(0, HOUR);
    // A job that died before it could count the attempt, as when the database was away.
    const find = vi
      .spyOn(prisma.webhookEvent, 'findUnique')
      .mockRejectedValue(new Error('database is away'));
    await enqueue(
      QUEUES.webhooks,
      JOBS.webhooks.process,
      { webhookEventId: row.id },
      { jobId: `webhook-${row.id}-a0`, attempts: 1 }
    );
    await vi.waitFor(() => expect(find).toHaveBeenCalled(), { timeout: 5_000 });
    await new Promise((resolve) => setTimeout(resolve, 500));
    find.mockRestore();

    await sweepWebhookEvents();
    await processed(row.id);
  });
});
