import { afterAll, expect, it, vi } from 'vitest';
import { deleteUsers } from '../../../../tests/helpers/factories';
import { describeIntegration } from '../../../../tests/helpers/infra';
import { disconnectPrisma, prisma } from '../../../config/prisma';
import { disconnectRedis } from '../../../config/redis';
import {
  balances,
  D,
  expectLedgerIntact,
  key,
  ledgerOf,
  makeUser,
} from './kit';
import {} from '../wallet.presenter';
import { refundTransaction } from '../wallet.refund';
import { creditNow, reserveDebit } from '../wallet.service';
import { settleTransaction } from '../wallet.settlement';

vi.mock('../../../common/utils/telegram', () => ({
  alertOps: vi.fn().mockResolvedValue(undefined),
}));

const made: string[] = [];
const user = async (o: Parameters<typeof makeUser>[0]) => {
  const u = await makeUser(o);
  made.push(u.id);
  return u;
};

afterAll(async () => {
  await deleteUsers(made);
  await disconnectPrisma();
  await disconnectRedis();
});

describeIntegration('refundTransaction', () => {
  it('gives a successful debit back to the buckets it came from, once', async () => {
    const u = await user({
      money: { RESTRICTED: '300.00', AVAILABLE: '500.00' },
    });
    const t = await reserveDebit({
      userId: u.id,
      category: 'BILLS',
      amount: D('600.00'),
      fee: D('10.00'),
      idempotencyKey: key(),
    });
    await settleTransaction(t.id, { status: 'success' });
    expect(await balances(u.id)).toMatchObject({
      restricted: '0.00',
      available: '190.00',
    });
    const refunded = await refundTransaction(t.id, {
      reason: 'Vendor did not deliver',
    });
    expect(refunded.status).toBe('REFUNDED');
    expect(await balances(u.id)).toMatchObject({
      restricted: '300.00',
      available: '500.00',
      locked: '0.00',
    });
    const again = await refundTransaction(t.id, { reason: 'twice' });
    expect(again.id).toBe(refunded.id);
    expect((await balances(u.id)).available).toBe('500.00');
    expect(
      (await ledgerOf(t.id)).filter((e) => e.category === 'REFUND')
    ).toHaveLength(2);
    await expectLedgerIntact();
  });

  it('refunds only successful debits', async () => {
    const u = await user({ money: { AVAILABLE: '1000.00' } });
    const open = await reserveDebit({
      userId: u.id,
      category: 'BILLS',
      amount: D('100.00'),
      idempotencyKey: key(),
    });
    await expect(
      refundTransaction(open.id, { reason: 'x' })
    ).rejects.toMatchObject({ code: 'CONFLICT' });
    const credit = await creditNow({
      userId: u.id,
      category: 'ADJUSTMENT',
      amount: D('50.00'),
      bucket: 'AVAILABLE',
    });
    await expect(
      refundTransaction(credit.id, { reason: 'x' })
    ).rejects.toMatchObject({ code: 'CONFLICT' });
  });

  it('writes an audit row when a person does it', async () => {
    const admin = await user({});
    const u = await user({ money: { AVAILABLE: '1000.00' } });
    const t = await reserveDebit({
      userId: u.id,
      category: 'BILLS',
      amount: D('100.00'),
      idempotencyKey: key(),
    });
    await settleTransaction(t.id, { status: 'success' });
    await refundTransaction(t.id, {
      reason: 'Customer complaint',
      actorId: admin.id,
    });
    const audit = await prisma.auditLog.findFirstOrThrow({
      where: { entityId: t.id, action: 'wallet.refund' },
    });
    expect(audit).toMatchObject({
      actorId: admin.id,
      reason: 'Customer complaint',
    });
  });
});
