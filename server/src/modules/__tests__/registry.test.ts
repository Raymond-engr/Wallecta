import { describe, expect, it } from 'vitest';
import { modules } from '..';
import * as wallet from '../wallet';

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

  it('has admin routes only on admin, support and wallet for now, and workers only on notifications, users, wallet and webhooks', () => {
    expect(
      modules
        .filter((m) => m.adminRoutes)
        .map((m) => m.name)
        .sort()
    ).toEqual(['admin', 'support', 'wallet']);
    expect(
      modules
        .filter((m) => m.startWorkers)
        .map((m) => m.name)
        .sort()
    ).toEqual(['notifications', 'users', 'wallet', 'webhooks']);
  });
});

describe('typed stubs (CONTRACTS sections 8 and 9)', () => {
  it('the wallet money API exists with every function of section 8', () => {
    for (const name of [
      'createWallet',
      'getBalances',
      'reserveDebit',
      'openCredit',
      'beginProviderCall',
      'settleTransaction',
      'creditNow',
      'debitNow',
      'refundTransaction',
      'transferP2P',
      'requestBankPayout',
      'getTransaction',
      'listTransactions',
      'registerStatusResolver',
    ] as const) {
      expect(typeof wallet[name]).toBe('function');
    }
  });
});
