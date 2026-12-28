import { afterAll, expect, it, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../../../app';
import { signIn, truncateAll } from '../../../../tests/helpers/factories';
import { describeIntegration } from '../../../../tests/helpers/infra';
import { disconnectPrisma, prisma } from '../../../config/prisma';
import { disconnectRedis } from '../../../config/redis';
import { closeQueues } from '../../../queues';
import { balances, expectLedgerIntact, key, makeUser } from './kit';

vi.mock('../../../common/utils/telegram', () => ({
  alertOps: vi.fn().mockResolvedValue(undefined),
}));

afterAll(async () => {
  await truncateAll();
  await closeQueues();
  await disconnectPrisma();
  await disconnectRedis();
});

describeIntegration('taking back bonus money', () => {
  it('lets finance debit the BONUS bucket it names, and no other', async () => {
    await truncateAll();
    const staff = await makeUser({});
    await prisma.user.update({
      where: { id: staff.id },
      data: { role: 'FINANCE_OPS' },
    });
    const { token } = await signIn({ id: staff.id, role: 'FINANCE_OPS' });
    const user = await makeUser({ money: { BONUS: '500', AVAILABLE: '500' } });
    const debit = (amount: string) =>
      request(createApp())
        .post('/api/v1/admin/wallet/adjustments')
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', key())
        .send({
          userId: user.id,
          direction: 'DEBIT',
          bucket: 'BONUS',
          amount,
          reason: 'referral abuse',
        });

    expect((await debit('200')).status).toBe(201);
    // More than the bonus holds: it must not spill into the other buckets.
    expect((await debit('400')).status).toBe(402);
    expect(await balances(user.id)).toMatchObject({
      bonus: '300.00',
      available: '500.00',
    });
    await expectLedgerIntact();
  });
});
