import { randomUUID } from 'node:crypto';
import { afterAll, expect, it } from 'vitest';
import { disconnectPrisma, prisma } from '../../src/config/prisma';
import { disconnectRedis } from '../../src/config/redis';
import { cleanup } from '../../src/queues/platform.jobs';
import { createUser, deleteUsers } from '../helpers/factories';
import { describeIntegration } from '../helpers/infra';

const userIds: string[] = [];

afterAll(async () => {
  await deleteUsers(userIds);
  await disconnectPrisma();
  await disconnectRedis();
});

describeIntegration('maintenance cleanup', () => {
  it('removes expired idempotency keys and keeps live ones', async () => {
    const user = await createUser();
    userIds.push(user.id);
    const make = (expiresAt: Date) =>
      prisma.idempotencyKey.create({
        data: {
          userId: user.id,
          key: randomUUID(),
          route: 'POST /x',
          requestHash: 'h',
          expiresAt,
        },
      });
    const expired = await make(new Date(Date.now() - 60_000));
    const live = await make(new Date(Date.now() + 60_000));

    await cleanup();

    expect(
      await prisma.idempotencyKey.findUnique({ where: { id: expired.id } })
    ).toBeNull();
    expect(
      await prisma.idempotencyKey.findUnique({ where: { id: live.id } })
    ).not.toBeNull();
  });
});
