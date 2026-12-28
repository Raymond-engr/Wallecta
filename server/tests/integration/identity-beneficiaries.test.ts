import { afterAll, beforeEach, expect, it, vi } from 'vitest';
import type * as Queues from '../../src/queues';
import { prisma, disconnectPrisma } from '../../src/config/prisma';
import { disconnectRedis } from '../../src/config/redis';
import { closeQueues, enqueueNotification } from '../../src/queues';
import {
  deactivatePushToken,
  registerPushToken,
} from '../../src/modules/notifications';

import { fakeEmail } from '../../src/providers';
import { deleteUsers } from '../helpers/factories';
import { describeIntegration } from '../helpers/infra';
import { actor, call, dataOf, errorCode } from '../helpers/identity';

vi.mock('../../src/queues', async (importOriginal) => ({
  ...(await importOriginal<typeof Queues>()),
  enqueueNotification: vi.fn().mockResolvedValue(undefined),
}));
// A full replacement, not a partial one: users and notifications import each other, so loading
// the real notifications module here would pull in a second, unmocked copy of users.
vi.mock('../../src/modules/notifications', () => ({
  notificationsModule: { name: 'notifications', routes: [] },
  NOTIFICATION_TYPES: {},
  registerPushToken: vi.fn().mockResolvedValue(undefined),
  deactivatePushToken: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('../../src/modules/wallet', () => ({
  walletModule: { name: 'wallet', routes: [] },
  createWallet: vi.fn().mockResolvedValue(undefined),
}));

beforeEach(() => {
  fakeEmail.outbox.length = 0;
  vi.mocked(enqueueNotification).mockClear();
  vi.mocked(registerPushToken).mockClear();
  vi.mocked(deactivatePushToken).mockClear();
});

afterAll(async () => {
  await deleteUsers(['x']);
  await closeQueues();
  await disconnectPrisma();
  await disconnectRedis();
});

describeIntegration('beneficiaries', () => {
  const bank = {
    category: 'BANK',
    label: 'Mum',
    identifier: '0123456789',
    providerCode: '058',
  };

  it('saves, lists, renames and removes a beneficiary', async () => {
    const { token } = await actor();
    const created = await call('post', '/users/beneficiaries', { token }).send(
      bank
    );
    expect(created.status).toBe(201);
    const id = dataOf<{ id: string }>(created).id;

    const list = await call('get', '/users/beneficiaries', { token });
    expect(dataOf<unknown[]>(list)).toHaveLength(1);
    expect((list.body as { meta: { total: number } }).meta.total).toBe(1);

    const renamed = await call('patch', `/users/beneficiaries/${id}`, {
      token,
    }).send({ label: 'Mother' });
    expect(dataOf(renamed)).toMatchObject({
      label: 'Mother',
      identifier: '0123456789',
    });

    expect(
      (await call('delete', `/users/beneficiaries/${id}`, { token })).status
    ).toBe(200);
    expect(
      dataOf<unknown[]>(await call('get', '/users/beneficiaries', { token }))
    ).toHaveLength(0);
  });

  it('rejects a duplicate with CONFLICT', async () => {
    const { token } = await actor();
    await call('post', '/users/beneficiaries', { token }).send(bank);
    const again = await call('post', '/users/beneficiaries', { token }).send({
      ...bank,
      label: 'Other name',
    });
    expect(again.status).toBe(409);
    expect(errorCode(again)).toBe('CONFLICT');
  });

  it('checks bank details and normalises a wallet tag', async () => {
    const { token } = await actor();
    for (const body of [
      { ...bank, identifier: '12345' },
      { ...bank, providerCode: '' },
      { category: 'NOT_A_CATEGORY', label: 'x', identifier: 'y' },
      { category: 'WALLECTA_TAG', label: 'Friend', identifier: '@a' },
    ]) {
      expect(
        (await call('post', '/users/beneficiaries', { token }).send(body))
          .status
      ).toBe(400);
    }
    const tag = await call('post', '/users/beneficiaries', { token }).send({
      category: 'WALLECTA_TAG',
      label: 'Friend',
      identifier: '@Chidi99',
    });
    expect(dataOf(tag)).toMatchObject({
      identifier: 'chidi99',
      providerCode: '',
    });
  });

  it('pages the list and filters by category, newest first', async () => {
    const { token } = await actor();
    for (let i = 0; i < 3; i += 1)
      await call('post', '/users/beneficiaries', { token }).send({
        category: 'AIRTIME',
        label: `Line ${i}`,
        identifier: `0803000000${i}`,
      });
    await call('post', '/users/beneficiaries', { token }).send(bank);
    const page = await call(
      'get',
      '/users/beneficiaries?category=AIRTIME&limit=2&page=1',
      { token }
    );
    expect(dataOf<{ label: string }[]>(page).map((b) => b.label)).toEqual([
      'Line 2',
      'Line 1',
    ]);
    expect((page.body as { meta: unknown }).meta).toMatchObject({
      total: 3,
      totalPages: 2,
    });
  });

  it('shows another person’s beneficiary as not found, for read, rename and delete', async () => {
    const owner = await actor();
    const stranger = await actor();
    const created = await call('post', '/users/beneficiaries', {
      token: owner.token,
    }).send(bank);
    const id = dataOf<{ id: string }>(created).id;
    expect(
      (
        await call('patch', `/users/beneficiaries/${id}`, {
          token: stranger.token,
        }).send({ label: 'Mine' })
      ).status
    ).toBe(404);
    expect(
      (
        await call('delete', `/users/beneficiaries/${id}`, {
          token: stranger.token,
        })
      ).status
    ).toBe(404);
    expect(
      dataOf<unknown[]>(
        await call('get', '/users/beneficiaries', { token: stranger.token })
      )
    ).toHaveLength(0);
    expect(
      await prisma.savedBeneficiary.count({ where: { id, label: 'Mum' } })
    ).toBe(1);
  });

  it('stops at 200 per person', async () => {
    const { user, token } = await actor();
    await prisma.savedBeneficiary.createMany({
      data: Array.from({ length: 200 }, (_, i) => ({
        userId: user.id,
        category: 'AIRTIME' as const,
        label: `n${i}`,
        identifier: `080${String(i).padStart(8, '0')}`,
      })),
    });
    const res = await call('post', '/users/beneficiaries', { token }).send(
      bank
    );
    expect(res.status).toBe(403);
    expect(errorCode(res)).toBe('LIMIT_EXCEEDED');
  });

  it('needs a session and a valid id', async () => {
    const { token } = await actor();
    expect((await call('get', '/users/beneficiaries')).status).toBe(401);
    expect(
      (await call('delete', '/users/beneficiaries/not-a-uuid', { token }))
        .status
    ).toBe(400);
  });
});
