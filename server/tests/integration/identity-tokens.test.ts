import { afterAll, beforeEach, expect, it, vi } from 'vitest';
import type * as Queues from '../../src/queues';
import { keyedHash } from '../../src/common/utils/crypto';
import { prisma, disconnectPrisma } from '../../src/config/prisma';
import { disconnectRedis, redis } from '../../src/config/redis';
import { closeQueues } from '../../src/queues';
import { fakeEmail } from '../../src/providers';
import { deleteUsers } from '../helpers/factories';
import { describeIntegration } from '../helpers/infra';
import {
  call,
  dataOf,
  errorCode,
  lastCode,
  loginAs,
  makeUser,
  PASSWORD,
  refreshCookie,
  setCookies,
} from '../helpers/identity';

vi.mock('../../src/queues', async (importOriginal) => ({
  ...(await importOriginal<typeof Queues>()),
  enqueueNotification: vi.fn().mockResolvedValue(undefined),
}));

beforeEach(() => {
  fakeEmail.outbox.length = 0;
});

afterAll(async () => {
  await deleteUsers(['x']);
  await closeQueues();
  await disconnectPrisma();
  await disconnectRedis();
});

const cookieHeader = (token: string) => ({
  Cookie: `wallecta_refresh=${token}`,
});
const mobile = { 'x-app-surface': 'mobile' };
const refreshHash = (token: string) => keyedHash('refresh-token', token);

/** A web login: the access token and the refresh cookie. */
async function webSession() {
  const user = await makeUser();
  const { res } = await loginAs(user);
  return {
    user,
    access: dataOf<{ accessToken: string }>(res).accessToken,
    refresh: refreshCookie(res)!,
  };
}

const me = (token: string) => call('get', '/users/me', { token });

describeIntegration('POST /auth/refresh', () => {
  it('rotates the cookie and the new access token works', async () => {
    const { refresh } = await webSession();
    const res = await call('post', '/auth/refresh', {
      headers: cookieHeader(refresh),
    }).send({});
    expect(res.status).toBe(200);
    const next = refreshCookie(res)!;
    expect(next).toBeTruthy();
    expect(next).not.toBe(refresh);
    expect(
      (await me(dataOf<{ accessToken: string }>(res).accessToken)).status
    ).toBe(200);
    // The new token rotates again: the chain keeps going.
    const again = await call('post', '/auth/refresh', {
      headers: cookieHeader(next),
    }).send({});
    expect(again.status).toBe(200);
  });

  it('mobile sends the token in the body and gets the next one back in the body', async () => {
    const user = await makeUser();
    const login = await call('post', '/auth/login', {
      headers: { ...mobile, 'x-device-id': 'device-for-mobile-1' },
    }).send({ email: user.email, password: PASSWORD });
    // A new device: finish with the emailed code.
    const done = await call('post', '/auth/login', {
      headers: {
        ...mobile,
        'x-device-id': 'device-for-mobile-1',
        'x-otp-code': lastCode(),
      },
    }).send({ email: user.email, password: PASSWORD });
    expect(login.status).toBe(403);
    const first = dataOf<{ refreshToken: string }>(done).refreshToken;
    const res = await call('post', '/auth/refresh', { headers: mobile }).send({
      refreshToken: first,
    });
    expect(res.status).toBe(200);
    const next = dataOf<{ refreshToken: string }>(res).refreshToken;
    expect(next).toHaveLength(43);
    expect(next).not.toBe(first);
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  it('a mobile client never has a cookie read for it, and a web client never has the body read', async () => {
    const { refresh } = await webSession();
    const asMobile = await call('post', '/auth/refresh', {
      headers: { ...mobile, ...cookieHeader(refresh) },
    }).send({});
    expect(asMobile.status).toBe(401);
    const asWeb = await call('post', '/auth/refresh').send({
      refreshToken: refresh,
    });
    expect(asWeb.status).toBe(401);
  });

  it('answers 401 and clears the cookie for a missing, unknown or expired token', async () => {
    for (const headers of [{}, cookieHeader('a'.repeat(43))]) {
      const res = await call('post', '/auth/refresh', { headers }).send({});
      expect(res.status).toBe(401);
      expect(errorCode(res)).toBe('UNAUTHORIZED');
    }
    const dead = await call('post', '/auth/refresh', {
      headers: cookieHeader('a'.repeat(43)),
    }).send({});
    const cleared = setCookies(dead).find((c) =>
      c.startsWith('wallecta_refresh=')
    );
    expect(cleared).toMatch(/Expires=Thu, 01 Jan 1970/);
  });

  it('parallel requests with the same token all succeed and all get the same successor', async () => {
    const { refresh, access } = await webSession();
    const results = await Promise.all(
      Array.from({ length: 6 }, () =>
        call('post', '/auth/refresh', { headers: cookieHeader(refresh) }).send(
          {}
        )
      )
    );
    expect(results.map((r) => r.status)).toEqual([
      200, 200, 200, 200, 200, 200,
    ]);
    const successors = new Set(results.map((r) => refreshCookie(r)));
    expect(successors.size).toBe(1);
    expect((await me(access)).status).toBe(200);
    const next = await call('post', '/auth/refresh', {
      headers: cookieHeader([...successors][0]!),
    }).send({});
    expect(next.status).toBe(200);
  });

  it('a token used again after the grace window ends the whole session', async () => {
    const { refresh, access } = await webSession();
    const second = await call('post', '/auth/refresh', {
      headers: cookieHeader(refresh),
    }).send({});
    const successor = refreshCookie(second)!;
    // The window is over once the grace key is gone.
    await redis.del(`refresh-grace:${refreshHash(refresh)}`);
    const replay = await call('post', '/auth/refresh', {
      headers: cookieHeader(refresh),
    }).send({});
    expect(replay.status).toBe(401);
    // Everything of that session is dead: the successor and the access token.
    expect(
      (
        await call('post', '/auth/refresh', {
          headers: cookieHeader(successor),
        }).send({})
      ).status
    ).toBe(401);
    expect((await me(access)).status).toBe(401);
  });

  it('keeps the refresh token only as a hash in Redis', async () => {
    const { refresh } = await webSession();
    expect(await redis.exists(`refresh:${refresh}`)).toBe(0);
    expect(await redis.exists(`refresh:${refreshHash(refresh)}`)).toBe(1);
    const grace = await call('post', '/auth/refresh', {
      headers: cookieHeader(refresh),
    }).send({});
    const stored = await redis.get(`refresh-grace:${refreshHash(refresh)}`);
    expect(stored).toBeTruthy();
    expect(stored).not.toContain(refreshCookie(grace)!);
  });

  it('refuses a suspended user and ends their sessions', async () => {
    const { user, refresh, access } = await webSession();
    await prisma.user.update({
      where: { id: user.id },
      data: { isSuspended: true },
    });
    const res = await call('post', '/auth/refresh', {
      headers: cookieHeader(refresh),
    }).send({});
    expect(res.status).toBe(403);
    expect(errorCode(res)).toBe('ACCOUNT_SUSPENDED');
    expect((await me(access)).status).toBe(401);
  });

  it('refuses a token whose session was revoked', async () => {
    const { user, refresh } = await webSession();
    await redis.del(
      await redis
        .smembers(`sessions:user:${user.id}`)
        .then((ids) => ids.map((id) => `session:${id}`))
    );
    const res = await call('post', '/auth/refresh', {
      headers: cookieHeader(refresh),
    }).send({});
    expect(res.status).toBe(401);
  });

  it('answers 429 when the refresh bucket is spent, not 401', async () => {
    const ip = '10.9.9.9';
    await redis.del(`rl:auth-refresh:ip:${ip}`);
    let last = 0;
    for (let i = 0; i < 61; i += 1)
      last = (await call('post', '/auth/refresh', { ip }).send({})).status;
    expect(last).toBe(429);
  });
});

describeIntegration('POST /auth/logout', () => {
  it('ends the session named by the access token and clears the cookie', async () => {
    const { access, refresh } = await webSession();
    const res = await call('post', '/auth/logout', {
      token: access,
      headers: cookieHeader(refresh),
    }).send({});
    expect(res.status).toBe(200);
    expect((await me(access)).status).toBe(401);
    expect(
      (
        await call('post', '/auth/refresh', {
          headers: cookieHeader(refresh),
        }).send({})
      ).status
    ).toBe(401);
    expect(setCookies(res)[0]).toMatch(/wallecta_refresh=;/);
  });

  it('works with the refresh token alone, for a person whose access token has expired', async () => {
    const { access, refresh } = await webSession();
    const res = await call('post', '/auth/logout', {
      headers: cookieHeader(refresh),
    }).send({});
    expect(res.status).toBe(200);
    expect((await me(access)).status).toBe(401);
  });

  it('answers 200 for nothing at all, and an invalid token ends nothing', async () => {
    const other = await webSession();
    const res = await call('post', '/auth/logout', { token: 'not.a.jwt' }).send(
      {}
    );
    expect(res.status).toBe(200);
    expect((await me(other.access)).status).toBe(200);
  });

  it('leaves the same person’s other sessions alone', async () => {
    const user = await makeUser();
    const a = await loginAs(user);
    const b = await loginAs(user, a.device);
    await call('post', '/auth/logout', {
      token: dataOf<{ accessToken: string }>(a.res).accessToken,
    }).send({});
    expect(
      (await me(dataOf<{ accessToken: string }>(b.res).accessToken)).status
    ).toBe(200);
  });
});
