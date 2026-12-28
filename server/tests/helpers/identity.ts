import { randomInt, randomUUID } from 'node:crypto';
import request from 'supertest';
import { createApp } from '../../src/app';
import { redis } from '../../src/config/redis';
import type { OtpPurpose } from '../../src/common/utils/otp';
import { prisma } from '../../src/config/prisma';
import type { User } from '../../src/generated/prisma/client';
import { authModule } from '../../src/modules/auth';
import { usersModule } from '../../src/modules/users';
import { fakeEmail } from '../../src/providers';
import { createUser, hashForTest, signIn } from './factories';

// Shared by the identity integration tests: the real app with only auth and users mounted.
export const app = createApp({ modules: [authModule, usersModule] });

export const PASSWORD = 'correct horse battery';

/** A new address for every call, so tests never share a rate-limit bucket (the app trusts one proxy hop). */
export const freshIp = () =>
  `10.${randomInt(1, 255)}.${randomInt(1, 255)}.${randomInt(1, 255)}`;

type Method = 'get' | 'post' | 'patch' | 'delete';

export function call(
  method: Method,
  path: string,
  options: {
    ip?: string;
    token?: string;
    headers?: Record<string, string>;
  } = {}
) {
  const req = request(app)
    [method](`/api/v1${path}`)
    .set('X-Forwarded-For', options.ip ?? freshIp());
  if (options.token) req.set('Authorization', `Bearer ${options.token}`);
  for (const [name, value] of Object.entries(options.headers ?? {}))
    req.set(name, value);
  return req;
}

export const newDeviceId = () => `dev-${randomUUID()}`;

/** The 6-digit code in the newest email. */
export function lastCode(): string {
  const text = fakeEmail.last()?.text ?? '';
  const code = /\b(\d{6})\b/.exec(text)?.[1];
  if (!code) throw new Error('The newest email holds no code');
  return code;
}

export const sentTo = (email: string) =>
  fakeEmail.outbox.filter((message) => message.to === email);

/** The 60 s resend wait would make every second code in a test file fail. */
export const clearOtpCooldown = (userId: string, purpose: OtpPurpose) =>
  redis.del(`otp:cooldown:${purpose}:${userId}`);

export function setCookies(res: {
  headers: Record<string, unknown>;
}): string[] {
  const raw = res.headers['set-cookie'];
  if (Array.isArray(raw)) return raw as string[];
  return typeof raw === 'string' ? [raw] : [];
}

export function refreshCookie(res: {
  headers: Record<string, unknown>;
}): string | undefined {
  const line = setCookies(res).find((c) => c.startsWith('wallecta_refresh='));
  const value = line?.split(';')[0]?.slice('wallecta_refresh='.length);
  return value || undefined;
}

type Overrides = Parameters<typeof createUser>[0];

/** A verified user whose password is PASSWORD. */
export async function makeUser(overrides: Overrides = {}): Promise<User> {
  const user = await createUser(overrides);
  return prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashForTest(PASSWORD) },
  });
}

/** Logs in over HTTP from a device the user has used before (or the review account, which needs none). */
export async function loginAs(user: User, device = newDeviceId()) {
  await clearOtpCooldown(user.id, 'LOGIN_DEVICE');
  const first = await call('post', '/auth/login', {
    headers: { 'x-device-id': device },
  }).send({ email: user.email, password: PASSWORD });
  if (first.status === 200) return { res: first, device };
  // A new device: answer the emailed code.
  const second = await call('post', '/auth/login', {
    headers: { 'x-device-id': device, 'x-otp-code': lastCode() },
  }).send({ email: user.email, password: PASSWORD });
  return { res: second, device };
}

export const errorCode = (res: { body: unknown }) =>
  (res.body as { error?: { code?: string } }).error?.code;

export const dataOf = <T = Record<string, unknown>>(res: { body: unknown }) =>
  (res.body as { data: T }).data;

/** A valid Nigerian mobile number nobody has used. */
export const newPhone = () =>
  `+23480${String(Math.floor(Math.random() * 1e8)).padStart(8, '0')}`;

/** A verified user and a token for a live session (no login round trip). */
export async function actor(overrides: Overrides = {}) {
  const user = await createUser(overrides);
  const { token } = await signIn(user);
  return { user, token };
}
