import { describe, expect, it, vi } from 'vitest';
import type * as Auth from '../../auth';
import type * as Registry from '../../index';
import type * as Notifications from '../../notifications';
import type * as Users from '../index';
import type * as Wallet from '../../wallet';

// `import()` with a relative path does not type-check in this project, so the modules are loaded
// through vi.importActual, which also skips mocks.
const load = {
  users: () => vi.importActual<typeof Users>('../index'),
  notifications: () =>
    vi.importActual<typeof Notifications>('../../notifications'),
  wallet: () => vi.importActual<typeof Wallet>('../../wallet'),
  auth: () => vi.importActual<typeof Auth>('../../auth'),
  registry: () => vi.importActual<typeof Registry>('../../index'),
};

// CONTRACTS makes these modules call each other: notifications reads a contact from users, users
// hands a push token to notifications, users reads balances from wallet. That is a cycle in the
// import graph (ARCHITECTURE 4.4). It is safe only while every cross-call happens inside a
// function, never while a module loads. This test fails the day someone breaks that, in either
// load order.
describe('modules that import each other load in any order', () => {
  it('users first', async () => {
    vi.resetModules();
    const users = await load.users();
    const notifications = await load.notifications();
    const wallet = await load.wallet();
    expect(users.usersModule.name).toBe('users');
    expect(typeof notifications.registerPushToken).toBe('function');
    expect(typeof wallet.getBalances).toBe('function');
  });

  it('notifications first', async () => {
    vi.resetModules();
    const notifications = await load.notifications();
    const users = await load.users();
    expect(notifications.notificationsModule.name).toBe('notifications');
    expect(typeof users.getUserContact).toBe('function');
  });

  it('wallet first', async () => {
    vi.resetModules();
    const wallet = await load.wallet();
    const users = await load.users();
    const auth = await load.auth();
    expect(typeof wallet.createWallet).toBe('function');
    expect(typeof users.findUserByHandle).toBe('function');
    expect(typeof auth.revokeAllSessions).toBe('function');
  });

  it('the full registry', async () => {
    vi.resetModules();
    const { modules } = await load.registry();
    expect(modules.map((m) => m.name)).toContain('users');
  });
});
