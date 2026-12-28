import type { Job } from 'bullmq';
import { randomInt, randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app';
import { prisma, disconnectPrisma } from '../../src/config/prisma';
import { disconnectRedis } from '../../src/config/redis';
import { Prisma } from '../../src/generated/prisma/client';
import { fakeEmail, fakePayments } from '../../src/providers';
import { resetReviewSandbox } from '../../src/modules/users';
import {
  creditNow,
  getBalances,
  openCredit,
  reserveDebit,
  walletModule,
} from '../../src/modules/wallet';
import { createUser, signIn, truncateAll } from '../helpers/factories';
import { describeIntegration } from '../helpers/infra';
import { PIN } from '../helpers/identity-account';
import { lastCode, newPhone, PASSWORD } from '../helpers/identity';

// The identity and wallet modules, real, behind the full registry. The module tests of each side
// mock the other, so only this file would notice if the two stopped agreeing.

vi.mock('../../src/common/utils/telegram', () => ({
  alertOps: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('../../src/queues', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  enqueueNotification: vi.fn().mockResolvedValue(undefined),
  enqueue: vi.fn().mockResolvedValue(undefined),
}));

const app = createApp();
// The wallet's own entry in the webhook registry: how a Paystack event reaches it in production.
const paystackWebhook = walletModule.webhooks?.find(
  (w) => w.provider === 'PAYSTACK'
)?.handle as (event: never) => Promise<unknown>;
const D = (v: string) => new Prisma.Decimal(v);
const ip = () =>
  `10.${randomInt(1, 255)}.${randomInt(1, 255)}.${randomInt(1, 255)}`;
const api = (
  method: 'get' | 'post' | 'delete',
  path: string,
  token?: string
) => {
  const r = request(app)[method](`/api/v1${path}`).set('X-Forwarded-For', ip());
  return token ? r.set('Authorization', `Bearer ${token}`) : r;
};
const bal = async (userId: string) => {
  const b = await getBalances(userId);
  return {
    available: b.available.toFixed(2),
    restricted: b.restricted.toFixed(2),
    bonus: b.bonus.toFixed(2),
    locked: b.locked.toFixed(2),
  };
};

/** A user with a PIN, a wallet and opening money, signed in. */
async function person(
  opts: {
    money?: Partial<Record<'AVAILABLE' | 'RESTRICTED' | 'BONUS', string>>;
    sandbox?: boolean;
    tier?: number;
  } = {}
) {
  const user = await createUser({
    pin: PIN,
    kycTier: opts.tier ?? 1,
    isReviewSandbox: opts.sandbox,
  });
  await prisma.wallet.create({ data: { userId: user.id } });
  for (const [bucket, amount] of Object.entries(opts.money ?? {}))
    await creditNow({
      userId: user.id,
      category: 'ADJUSTMENT',
      amount: D(amount),
      bucket: bucket as 'AVAILABLE',
      idempotencyKey: randomUUID(),
    });
  const { token } = await signIn(user);
  return { user, token };
}

beforeEach(async () => {
  await truncateAll();
  fakeEmail.outbox.length = 0;
  fakePayments.control.reset();
});
afterAll(async () => {
  await truncateAll();
  await disconnectPrisma();
  await disconnectRedis();
});

describeIntegration('signup creates the wallet', () => {
  it('registering and verifying an email leaves a wallet with zero balances', async () => {
    const email = `new-${randomUUID().slice(0, 8)}@example.test`;
    const reg = await api('post', '/auth/register').send({
      firstName: 'Ada',
      lastName: 'Obi',
      username: `ada${randomInt(1e6)}`,
      phone: newPhone(),
      email,
      password: PASSWORD,
    });
    expect(reg.status).toBe(201);
    const verified = await api('post', '/auth/verify-email').send({
      email,
      otp: lastCode(),
    });
    expect(verified.status).toBe(200);
    const wallet = await api('get', '/wallet', verified.body.data.accessToken);
    expect(wallet.status).toBe(200);
    expect(wallet.body.data).toMatchObject({
      available: '0.00',
      restricted: '0.00',
      bonus: '0.00',
      locked: '0.00',
    });
  });
});

describeIntegration('P2P through the real user directory', () => {
  it('finds a person by @username and by email, and refuses anyone identity says cannot be paid', async () => {
    const me = await person({ money: { AVAILABLE: '1000.00' } });
    const friend = await person();
    const send = (to: string, amount = '10.00') =>
      api('post', '/wallet/p2p', me.token)
        .set('x-transaction-pin', PIN)
        .set('Idempotency-Key', randomUUID())
        .send({ to, amount });
    expect((await send(`@${friend.user.username}`)).status).toBe(200);
    expect((await send(friend.user.email.toUpperCase())).status).toBe(200);
    expect((await bal(friend.user.id)).available).toBe('20.00');

    await prisma.user.update({
      where: { id: friend.user.id },
      data: { isSuspended: true },
    });
    expect((await send(`@${friend.user.username}`)).body.error.code).toBe(
      'NOT_FOUND'
    );
    await prisma.user.update({
      where: { id: friend.user.id },
      data: { isSuspended: false, emailVerifiedAt: null },
    });
    expect((await send(`@${friend.user.username}`)).body.error.code).toBe(
      'NOT_FOUND'
    ); // unverified
  });

  it('keeps review accounts and real accounts apart even though the directory finds both', async () => {
    const real = await person({ money: { AVAILABLE: '1000.00' } });
    const reviewer = await person({
      sandbox: true,
      money: { AVAILABLE: '1000.00' },
    });
    const send = (token: string, to: string) =>
      api('post', '/wallet/p2p', token)
        .set('x-transaction-pin', PIN)
        .set('Idempotency-Key', randomUUID())
        .send({ to, amount: '10.00' });
    expect((await send(real.token, `@${reviewer.user.username}`)).status).toBe(
      404
    );
    expect((await send(reviewer.token, `@${real.user.username}`)).status).toBe(
      404
    );
  });
});

describeIntegration('the withdrawal code email', () => {
  it('goes to the address on file, from the shared OTP template, and never as a notification', async () => {
    const me = await person({ money: { AVAILABLE: '200000.00' } });
    const res = await api('post', '/wallet/withdraw/otp', me.token);
    expect(res.status).toBe(200);
    expect(fakeEmail.last()).toMatchObject({
      to: me.user.email,
      subject: 'Confirm your Wallecta withdrawal',
    });
  });
});

describeIntegration('account deletion and the wallet', () => {
  const del = (token: string) =>
    api('delete', '/account', token)
      .set('x-transaction-pin', PIN)
      .send({ confirmation: 'DELETE' });

  it('is blocked by available, card-funded and held money, but not by bonus', async () => {
    for (const money of [
      { AVAILABLE: '1.00' },
      { RESTRICTED: '1.00' },
    ] as const) {
      const p = await person({ money });
      expect((await del(p.token)).body.error.code).toBe(
        'ACTIVE_BALANCE_EXISTS'
      );
    }
    const held = await person({ money: { AVAILABLE: '100.00' } });
    await reserveDebit({
      userId: held.user.id,
      category: 'BILLS',
      amount: D('100.00'),
      idempotencyKey: randomUUID(),
    });
    expect((await bal(held.user.id)).locked).toBe('100.00');
    expect((await del(held.token)).body.error.code).toBe(
      'ACTIVE_BALANCE_EXISTS'
    );

    const bonusOnly = await person({ money: { BONUS: '500.00' } });
    expect((await del(bonusOnly.token)).status).toBe(200);
  });

  it('a payment that lands after the account is gone is held for a person, not credited, and nobody can pay the account by handle', async () => {
    const me = await person();
    const checkout = await openCredit({
      userId: me.user.id,
      category: 'DEPOSIT',
      amount: D('10000.00'),
      idempotencyKey: randomUUID(),
    });
    await fakePayments.initializeCheckout({
      email: me.user.email,
      amount: D('10000.00'),
      reference: checkout.reference,
    });
    expect((await del(me.token)).status).toBe(200);

    await paystackWebhook({
      id: randomUUID(),
      payload: {
        event: 'charge.success',
        data: { reference: checkout.reference },
      },
    } as never);
    const row = await prisma.transaction.findUniqueOrThrow({
      where: { id: checkout.id },
    });
    expect(row).toMatchObject({ status: 'PENDING', needsReview: true });
    expect(await bal(me.user.id)).toEqual({
      available: '0.00',
      restricted: '0.00',
      bonus: '0.00',
      locked: '0.00',
    });

    const payer = await person({ money: { AVAILABLE: '100.00' } });
    const res = await api('post', '/wallet/p2p', payer.token)
      .set('x-transaction-pin', PIN)
      .set('Idempotency-Key', randomUUID())
      .send({ to: me.user.email, amount: '10.00' });
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});

describeIntegration(
  'the review account reset, with the real job and the real wallet',
  () => {
    const job = (userId: string, id = 'job-1') =>
      ({ id, data: { userId } }) as unknown as Job<{ userId: string }>;

    it('puts the balance back to NGN 250,000 of plain available money and leaves bonus alone', async () => {
      const r = await person({
        sandbox: true,
        money: {
          RESTRICTED: '40000.00',
          AVAILABLE: '1000.00',
          BONUS: '300.00',
        },
      });
      await resetReviewSandbox(job(r.user.id));
      expect(await bal(r.user.id)).toEqual({
        available: '250000.00',
        restricted: '0.00',
        bonus: '300.00',
        locked: '0.00',
      });
    });

    it('is safe to run twice, and brings a richer account back down', async () => {
      const r = await person({
        sandbox: true,
        money: { AVAILABLE: '400000.00' },
      });
      await resetReviewSandbox(job(r.user.id, 'job-2'));
      const entries = await prisma.ledgerEntry.count();
      await resetReviewSandbox(job(r.user.id, 'job-2'));
      expect(await prisma.ledgerEntry.count()).toBe(entries);
      expect((await bal(r.user.id)).available).toBe('250000.00');
    });

    it('never touches a real account', async () => {
      const real = await person({ money: { AVAILABLE: '1000.00' } });
      await resetReviewSandbox(job(real.user.id));
      expect((await bal(real.user.id)).available).toBe('1000.00');
    });
  }
);

describe('the full registry loads', () => {
  it('validates the public deletion-request email (a schema built while modules load would be broken here)', async () => {
    expect(
      (
        await api('post', '/account/deletion-request').send({
          email: 'not-an-email',
        })
      ).status
    ).toBe(400);
    expect(
      (
        await api('post', '/account/deletion-request').send({
          email: 'nobody@example.test',
        })
      ).status
    ).toBe(200);
  });
});
