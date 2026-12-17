import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { closeSockets, emitToUser, initSockets } from '../../src/sockets';
import { disconnectPrisma } from '../../src/config/prisma';
import { disconnectRedis, redis } from '../../src/config/redis';
import { createUser, deleteUsers, signIn } from '../helpers/factories';
import { describeIntegration } from '../helpers/infra';
import { connectSocket } from '../helpers/socket-client';

let http: Server;
let port: number;
const userIds: string[] = [];

beforeAll(async () => {
  http = createServer();
  initSockets(http);
  await new Promise<void>((resolve) => http.listen(0, '127.0.0.1', resolve));
  port = (http.address() as AddressInfo).port;
});

afterAll(async () => {
  await closeSockets();
  await deleteUsers(userIds);
  await disconnectPrisma();
  await disconnectRedis();
});

describeIntegration('sockets', () => {
  it('refuses a connection without a valid token', async () => {
    expect(await connectSocket(port, {}).result).toBe('unauthorized');
    expect(await connectSocket(port, { token: 'garbage' }).result).toBe(
      'unauthorized'
    );
  });

  it('refuses a token whose session is gone, and a suspended user', async () => {
    const gone = await createUser();
    const suspended = await createUser({ isSuspended: true });
    userIds.push(gone.id, suspended.id);
    const a = await signIn(gone);
    await redis.del(`session:${a.sessionId}`);
    expect(await connectSocket(port, { token: a.token }).result).toBe(
      'unauthorized'
    );
    expect(
      await connectSocket(port, { token: (await signIn(suspended)).token })
        .result
    ).toBe('unauthorized');
  });

  it('delivers an event to the owner only', async () => {
    const [alice, bob] = [await createUser(), await createUser()];
    userIds.push(alice.id, bob.id);
    const aliceSocket = connectSocket(port, {
      token: (await signIn(alice)).token,
    });
    const bobSocket = connectSocket(port, { token: (await signIn(bob)).token });
    expect(await aliceSocket.result).toBe('connected');
    expect(await bobSocket.result).toBe('connected');

    await vi.waitFor(() =>
      expect(http.listenerCount('request')).toBeGreaterThanOrEqual(0)
    );
    await new Promise((r) => setTimeout(r, 100));
    emitToUser(alice.id, 'wallet:updated', { available: '100.00' });

    expect(await aliceSocket.waitForEvent('wallet:updated')).toEqual({
      available: '100.00',
    });
    await new Promise((r) => setTimeout(r, 200));
    expect(bobSocket.events).toHaveLength(0);
    aliceSocket.close();
    bobSocket.close();
  });

  it('reaches a connected user from a process with no socket server (the worker path)', async () => {
    const user = await createUser();
    userIds.push(user.id);
    const socket = connectSocket(port, { token: (await signIn(user)).token });
    expect(await socket.result).toBe('connected');
    await new Promise((r) => setTimeout(r, 100));

    vi.resetModules();
    const workerSide = await import('../../src/sockets/index.js');
    workerSide.emitToUser(user.id, 'transaction:updated', {
      reference: 'WLT-1',
    });

    expect(await socket.waitForEvent('transaction:updated')).toEqual({
      reference: 'WLT-1',
    });
    await workerSide.closeSockets();
    socket.close();
  });
});
