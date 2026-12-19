import { afterAll, describe, expect, it, vi } from 'vitest';
import { deleteUsers } from '../../../../tests/helpers/factories';
import { describeIntegration } from '../../../../tests/helpers/infra';
import { disconnectPrisma, prisma } from '../../../config/prisma';
import { disconnectRedis } from '../../../config/redis';
import { D, expectLedgerIntact, makeUser } from './kit';
import {
  createWallet,
  creditNow,
  debitNow,
  getBalances,
} from '../wallet.service';

vi.mock('../../../common/utils/telegram', () => ({
  alertOps: vi.fn().mockResolvedValue(undefined),
}));

// What the identity module (users.jobs.ts, account deletion, signup) expects of the wallet.
// These calls are copied from it, so a change here that breaks identity breaks a test.

const OPENING = D('250000.00');
const made: string[] = [];
const user = async (o: Parameters<typeof makeUser>[0]) => {
  const u = await makeUser({ sandbox: true, ...o });
  made.push(u.id);
  return u;
};

/** The review account reset, as identity writes it. */
async function restoreBalance(userId: string, jobId: string) {
  const key = `sandbox-reset-${jobId}`;
  const metadata = { sandboxReset: true };
  let balances = await getBalances(userId);
  if (balances.restricted.gt(0)) {
    await debitNow({
      userId,
      category: 'ADJUSTMENT',
      amount: balances.restricted,
      idempotencyKey: `${key}-restricted`,
      metadata,
    });
    balances = await getBalances(userId);
  }
  const difference = OPENING.minus(balances.available);
  if (difference.gt(0)) {
    await creditNow({
      userId,
      category: 'ADJUSTMENT',
      amount: difference,
      bucket: 'AVAILABLE',
      idempotencyKey: `${key}-credit`,
      metadata,
    });
  } else if (difference.lt(0)) {
    await debitNow({
      userId,
      category: 'ADJUSTMENT',
      amount: difference.abs(),
      idempotencyKey: `${key}-debit`,
      metadata,
    });
  }
}
const now = async (id: string) => {
  const b = await getBalances(id);
  return {
    available: b.available.toFixed(2),
    restricted: b.restricted.toFixed(2),
    bonus: b.bonus.toFixed(2),
    locked: b.locked.toFixed(2),
  };
};

afterAll(async () => {
  await deleteUsers(made);
  await disconnectPrisma();
  await disconnectRedis();
});

describe('getBalances', () => {
  it('has the Decimal fields identity compares with .gt and .minus', async () => {
    const u = await user({ money: { AVAILABLE: '5.00' } });
    const b = await getBalances(u.id);
    expect(Object.keys(b).sort()).toEqual([
      'available',
      'bonus',
      'locked',
      'restricted',
    ]);
    expect(b.available.gt(0)).toBe(true);
    expect(b.available.minus(D('1.00')).toFixed(2)).toBe('4.00');
  });
});

describeIntegration('the review account reset', () => {
  it('takes card-funded money out first, tops available up to NGN 250,000, and leaves bonus alone', async () => {
    const u = await user({
      money: { RESTRICTED: '40000.00', AVAILABLE: '1000.00', BONUS: '300.00' },
    });
    await restoreBalance(u.id, 'job-1');
    expect(await now(u.id)).toEqual({
      available: '250000.00',
      restricted: '0.00',
      bonus: '300.00',
      locked: '0.00',
    });
    await expectLedgerIntact();
  });

  it('brings a richer account back down, taking only what is over', async () => {
    const u = await user({ money: { AVAILABLE: '400000.00' } });
    await restoreBalance(u.id, 'job-2');
    expect((await now(u.id)).available).toBe('250000.00');
  });

  it('even when available money would have covered the card money, the card money is the one removed', async () => {
    const u = await user({
      money: { RESTRICTED: '5000.00', AVAILABLE: '250000.00' },
    });
    await restoreBalance(u.id, 'job-3');
    expect(await now(u.id)).toMatchObject({
      available: '250000.00',
      restricted: '0.00',
    });
  });

  it('is safe to run twice with the same job id', async () => {
    const u = await user({
      money: { RESTRICTED: '40000.00', AVAILABLE: '1000.00' },
    });
    await restoreBalance(u.id, 'job-4');
    const before = await prisma.transaction.count({ where: { userId: u.id } });
    await restoreBalance(u.id, 'job-4');
    expect(await prisma.transaction.count({ where: { userId: u.id } })).toBe(
      before
    );
    expect((await now(u.id)).available).toBe('250000.00');
    await expectLedgerIntact();
  });

  it('is not held back by the daily limit', async () => {
    const u = await user({ tier: 0, money: { AVAILABLE: '900000.00' } });
    await expect(restoreBalance(u.id, 'job-5')).resolves.toBeUndefined();
  });
});

describeIntegration('signup', () => {
  it('createWallet in the registration transaction can be repeated without harm', async () => {
    const u = await user({});
    await prisma.$transaction((tx) => createWallet(u.id, tx));
    await prisma.$transaction((tx) => createWallet(u.id, tx));
    expect(await prisma.wallet.count({ where: { userId: u.id } })).toBe(1);
  });
});
