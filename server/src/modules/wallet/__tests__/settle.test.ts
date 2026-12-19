import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest';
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
import { reserveDebit } from '../wallet.service';
import { beginProviderCall, settleTransaction } from '../wallet.settlement';

vi.mock('../../../common/utils/telegram', () => ({
  alertOps: vi.fn().mockResolvedValue(undefined),
}));
import { alertOps } from '../../../common/utils/telegram';

const made: string[] = [];
const user = async (o: Parameters<typeof makeUser>[0]) => {
  const u = await makeUser(o);
  made.push(u.id);
  return u;
};
const buy = (userId: string, amount: string, extra: object = {}) =>
  reserveDebit({
    userId,
    category: 'BILLS',
    amount: D(amount),
    idempotencyKey: key(),
    ...extra,
  });

beforeAll(() => undefined);
beforeEach(() => vi.mocked(alertOps).mockClear());
afterAll(async () => {
  await deleteUsers(made);
  await disconnectPrisma();
  await disconnectRedis();
});

describeIntegration('settleTransaction on a held debit', () => {
  it('success captures the hold: locked money leaves, status SUCCESS, fee gets its own entry', async () => {
    const u = await user({ money: { AVAILABLE: '1000.00' } });
    const t = await buy(u.id, '400.00', { fee: D('20.00') });
    expect(await beginProviderCall(t.id)).toBe(true);
    const done = await settleTransaction(t.id, {
      status: 'success',
      providerRef: 'V-1',
    });
    expect(done).toMatchObject({ status: 'SUCCESS', providerRef: 'V-1' });
    expect(done.settledAt).not.toBeNull();
    expect(await balances(u.id)).toMatchObject({
      available: '580.00',
      locked: '0.00',
    });
    const hold = await prisma.walletHold.findUniqueOrThrow({
      where: { transactionId: t.id },
    });
    expect(hold.status).toBe('CAPTURED');
    const keys = (await ledgerOf(t.id)).map((e) => e.idempotencyKey);
    expect(keys).toContain(`capture:${t.id}:LOCKED:DEBIT`);
    expect(keys).toContain(`fee:${t.id}:LOCKED:DEBIT`);
    await expectLedgerIntact();
  });

  it('failure releases the hold to the buckets the money came from', async () => {
    const u = await user({
      money: { RESTRICTED: '300.00', AVAILABLE: '500.00' },
    });
    const t = await buy(u.id, '600.00');
    const done = await settleTransaction(t.id, {
      status: 'failed',
      reason: 'Vendor said no',
    });
    expect(done).toMatchObject({
      status: 'FAILED',
      failureReason: 'Vendor said no',
    });
    expect(await balances(u.id)).toEqual({
      available: '500.00',
      restricted: '300.00',
      bonus: '0.00',
      locked: '0.00',
    });
    expect(
      (
        await prisma.walletHold.findUniqueOrThrow({
          where: { transactionId: t.id },
        })
      ).status
    ).toBe('RELEASED');
    await expectLedgerIntact();
  });

  it('pending never refunds: the order moves to PROCESSING and the money stays held', async () => {
    const u = await user({ money: { AVAILABLE: '1000.00' } });
    const t = await buy(u.id, '400.00');
    const pending = await settleTransaction(t.id, {
      status: 'pending',
      providerRef: 'V-2',
    });
    expect(pending).toMatchObject({ status: 'PROCESSING', providerRef: 'V-2' });
    expect(pending.nextRequeryAt).not.toBeNull();
    expect(await balances(u.id)).toMatchObject({
      available: '600.00',
      locked: '400.00',
    });
  });

  it('settling twice moves money once', async () => {
    const u = await user({ money: { AVAILABLE: '1000.00' } });
    const t = await buy(u.id, '400.00');
    await Promise.all([
      settleTransaction(t.id, { status: 'success' }),
      settleTransaction(t.id, { status: 'success' }),
      settleTransaction(t.id, { status: 'success' }),
    ]);
    expect(await balances(u.id)).toMatchObject({
      available: '600.00',
      locked: '0.00',
    });
    const captures = (await ledgerOf(t.id)).filter(
      (e) => e.category === 'CAPTURE'
    );
    expect(captures).toHaveLength(1);
    await expectLedgerIntact();
  });

  it('only one caller wins beginProviderCall', async () => {
    const u = await user({ money: { AVAILABLE: '1000.00' } });
    const t = await buy(u.id, '100.00');
    const wins = await Promise.all(
      Array.from({ length: 6 }, () => beginProviderCall(t.id))
    );
    expect(wins.filter(Boolean)).toHaveLength(1);
    expect(
      (await prisma.transaction.findUniqueOrThrow({ where: { id: t.id } }))
        .status
    ).toBe('PROCESSING');
    expect(await beginProviderCall(t.id)).toBe(false);
  });

  it('an answer that contradicts a final state moves no money, flags review and alerts', async () => {
    const u = await user({ money: { AVAILABLE: '1000.00' } });
    const ok = await buy(u.id, '100.00');
    await settleTransaction(ok.id, { status: 'success' });
    const after = await settleTransaction(ok.id, {
      status: 'failed',
      reason: 'late no',
    });
    expect(after).toMatchObject({ status: 'SUCCESS', needsReview: true });
    expect(after.reviewReason).toMatch(/failed after this was SUCCESS/);

    const bad = await buy(u.id, '100.00');
    await settleTransaction(bad.id, { status: 'failed', reason: 'no' });
    const late = await settleTransaction(bad.id, { status: 'success' });
    expect(late).toMatchObject({ status: 'FAILED', needsReview: true });
    expect(await balances(u.id)).toMatchObject({
      available: '900.00',
      locked: '0.00',
    });
    expect(vi.mocked(alertOps)).toHaveBeenCalledTimes(2);
    await expectLedgerIntact();
  });

  it('a repeated agreeing answer is quiet', async () => {
    const u = await user({ money: { AVAILABLE: '500.00' } });
    const t = await buy(u.id, '100.00');
    await settleTransaction(t.id, { status: 'failed', reason: 'no' });
    const again = await settleTransaction(t.id, {
      status: 'failed',
      reason: 'no again',
    });
    expect(again).toMatchObject({
      status: 'FAILED',
      needsReview: false,
      failureReason: 'no',
    });
    expect(vi.mocked(alertOps)).not.toHaveBeenCalled();
  });
});
