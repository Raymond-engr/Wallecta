import { describe, expect, it } from 'vitest';
import { AppError } from '../../common/errors';
import { modules } from '..';
import * as users from '../users';
import * as wallet from '../wallet';
import * as receipts from '../receipts';
import * as notifications from '../notifications';

const NAMES = [
  'auth',
  'users',
  'kyc',
  'wallet',
  'bills',
  'giftcards',
  'esims',
  'flights',
  'cards',
  'crypto',
  'receipts',
  'notifications',
  'support',
  'admin',
  'webhooks',
];

describe('module registry', () => {
  it('lists every module from day one, once each', () => {
    expect(modules.map((m) => m.name).sort()).toEqual([...NAMES].sort());
  });

  it('gives each route path to one module only, and a real router', () => {
    const paths = modules.flatMap((m) => (m.routes ?? []).map((r) => r.path));
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths.sort()).toEqual([
      '/account',
      '/auth',
      '/bills',
      '/cards',
      '/config',
      '/crypto',
      '/esims',
      '/flights',
      '/giftcards',
      '/kyc',
      '/notifications',
      '/receipts',
      '/support',
      '/users',
      '/wallet',
    ]);
    for (const route of modules.flatMap((m) => [
      ...(m.routes ?? []),
      ...(m.adminRoutes ?? []),
    ])) {
      expect(typeof route.router.use).toBe('function');
      expect(route.router).toHaveProperty('stack');
    }
  });

  it('has admin routes only on the admin module for now, and workers only on webhooks', () => {
    expect(modules.filter((m) => m.adminRoutes).map((m) => m.name)).toEqual([
      'admin',
    ]);
    expect(modules.filter((m) => m.startWorkers).map((m) => m.name)).toEqual([
      'webhooks',
    ]);
  });
});

describe('typed stubs (CONTRACTS sections 8 and 9)', () => {
  const D = 1 as never;

  it('the wallet money API exists with every function of section 8', () => {
    for (const name of [
      'createWallet',
      'getBalances',
      'reserveDebit',
      'openCredit',
      'settleTransaction',
      'creditNow',
      'debitNow',
      'refundTransaction',
      'transferP2P',
      'getTransaction',
      'listTransactions',
      'registerStatusResolver',
    ] as const) {
      expect(typeof wallet[name]).toBe('function');
    }
  });

  it('async stubs reject with INTERNAL_ERROR naming what is missing', async () => {
    const calls: Promise<unknown>[] = [
      wallet.getBalances('u'),
      wallet.reserveDebit(D),
      wallet.settleTransaction('t', { status: 'pending' }),
      wallet.listTransactions('u', {}),
      users.findUserByHandle('@ada'),
      users.getUserContact('u'),
      users.setKycTier('u', 1, D),
      notifications.registerPushToken('u', 'tok', 'IOS'),
      notifications.deactivatePushToken('tok'),
      receipts.getReceipt('u', 'WLT-1'),
    ];
    for (const call of calls) {
      await expect(call).rejects.toBeInstanceOf(AppError);
      await expect(call).rejects.toMatchObject({
        code: 'INTERNAL_ERROR',
        message: expect.stringMatching(/^Not implemented: /) as string,
      });
    }
  });

  it('registerStatusResolver throws at once, since it returns nothing to reject', () => {
    expect(() =>
      wallet.registerStatusResolver('BILLS', () =>
        Promise.resolve({ status: 'pending' })
      )
    ).toThrow(/^Not implemented: /);
  });
});
