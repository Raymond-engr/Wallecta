import { randomBytes } from 'node:crypto';
import { afterAll, beforeEach, expect, it, vi } from 'vitest';
import { prisma, disconnectPrisma } from '../../src/config/prisma';
import { disconnectRedis, redis } from '../../src/config/redis';
import { closeQueues } from '../../src/queues';
import { createWallet } from '../../src/modules/wallet';
import { fakeEmail } from '../../src/providers';
import { deleteUsers } from '../helpers/factories';
import { describeIntegration } from '../helpers/infra';
import {
  call,
  clearOtpCooldown,
  dataOf,
  errorCode,
  lastCode,
  makeUser,
  newDeviceId,
  PASSWORD,
  refreshCookie,
  sentTo,
} from '../helpers/identity';

// The wallet module is a stub until it merges (CONTRACTS section 8): the spy stands in for it.
vi.mock('../../src/modules/wallet', () => ({
  walletModule: { name: 'wallet', routes: [] },
  createWallet: vi.fn().mockResolvedValue(undefined),
}));

const tag = randomBytes(3).toString('hex');
const form = (over: Record<string, unknown> = {}) => ({
  firstName: 'Ada',
  lastName: 'Obi',
  username: `ada${tag}${randomBytes(2).toString('hex')}`,
  phone: `+23480${String(Math.floor(Math.random() * 1e8)).padStart(8, '0')}`,
  email: `ada-${tag}-${randomBytes(3).toString('hex')}@example.test`,
  password: PASSWORD,
  ...over,
});

beforeEach(() => {
  fakeEmail.outbox.length = 0;
  vi.mocked(createWallet).mockClear();
});

afterAll(async () => {
  await deleteUsers(['x']);
  await closeQueues();
  await disconnectPrisma();
  await disconnectRedis();
});

describeIntegration('POST /auth/register', () => {
  it('creates the user and the wallet together, sends the code and gives no tokens', async () => {
    const body = form();
    const res = await call('post', '/auth/register').send(body);
    expect(res.status).toBe(201);
    expect(dataOf(res)).toMatchObject({
      email: body.email,
      emailVerificationRequired: true,
      otpSent: true,
    });
    expect(res.headers['set-cookie']).toBeUndefined();
    expect(JSON.stringify(res.body)).not.toContain('accessToken');

    const user = await prisma.user.findUniqueOrThrow({
      where: { email: body.email },
    });
    expect(user.emailVerifiedAt).toBeNull();
    expect(user.role).toBe('USER');
    expect(user.passwordHash).toMatch(/^\$argon2id\$/);
    expect(user.referralCode).toMatch(/^[A-HJ-NP-Z2-9]{8}$/);
    expect(createWallet).toHaveBeenCalledWith(user.id, expect.anything());
    expect(sentTo(body.email)).toHaveLength(1);
    expect(lastCode()).toMatch(/^\d{6}$/);
  });

  it('normalises email and username, and refuses a name with digits', async () => {
    const body = form();
    const res = await call('post', '/auth/register').send({
      ...body,
      email: `  ${body.email.toUpperCase()} `,
      username: ` ${body.username.toUpperCase()}`,
    });
    expect(res.status).toBe(201);
    const user = await prisma.user.findUniqueOrThrow({
      where: { email: body.email },
    });
    expect(user.username).toBe(body.username);

    const bad = await call('post', '/auth/register').send(
      form({ firstName: 'Ada2' })
    );
    expect(bad.status).toBe(400);
    expect(errorCode(bad)).toBe('VALIDATION_ERROR');
  });

  it('names the field that is taken, and only that', async () => {
    const first = form();
    await call('post', '/auth/register').send(first);
    const res = await call('post', '/auth/register').send(
      form({ email: first.email, phone: first.phone })
    );
    expect(res.status).toBe(409);
    expect(errorCode(res)).toBe('CONFLICT');
    const fields = (
      res.body as { error: { details: { field: string }[] } }
    ).error.details.map((d) => d.field);
    expect(fields.sort()).toEqual(['email', 'phone']);
  });

  it('refuses reserved usernames, short passwords and an unknown referral code', async () => {
    for (const bad of [
      form({ username: 'admin' }),
      form({ password: 'short' }),
      form({ referralCode: 'NOSUCHCODE' }),
    ]) {
      const res = await call('post', '/auth/register').send(bad);
      expect(res.status).toBe(400);
    }
    expect(createWallet).not.toHaveBeenCalled();
  });

  it('links a valid referral code, in any letter case', async () => {
    const referrer = await prisma.user.update({
      where: { id: (await makeUser()).id },
      data: { referralCode: `RF${tag.toUpperCase()}Z9` },
    });
    const res = await call('post', '/auth/register').send(
      form({ referralCode: referrer.referralCode.toLowerCase() })
    );
    expect(res.status).toBe(201);
    const created = await prisma.user.findFirstOrThrow({
      where: { referredById: referrer.id },
    });
    expect(created.id).not.toBe(referrer.id);
  });

  it('keeps no user behind when the wallet cannot be created', async () => {
    vi.mocked(createWallet).mockRejectedValueOnce(new Error('wallet down'));
    const body = form();
    const res = await call('post', '/auth/register').send(body);
    expect(res.status).toBe(500);
    expect(
      await prisma.user.findUnique({ where: { email: body.email } })
    ).toBeNull();
  });

  it('still answers 201 when the mail server refuses, telling the client to offer a resend', async () => {
    const original = fakeEmail.send.bind(fakeEmail);
    vi.spyOn(fakeEmail, 'send').mockRejectedValueOnce(new Error('smtp down'));
    const res = await call('post', '/auth/register').send(form());
    vi.mocked(fakeEmail.send).mockImplementation(original);
    expect(res.status).toBe(201);
    expect(dataOf(res)).toMatchObject({ otpSent: false });
  });
});

describeIntegration('verify-email and resend-otp', () => {
  async function registered() {
    const body = form();
    await call('post', '/auth/register').send(body);
    const user = await prisma.user.findUniqueOrThrow({
      where: { email: body.email },
    });
    return { body, user, code: lastCode() };
  }

  it('verifies, signs the person in (web cookie) and remembers the device', async () => {
    const { body, user, code } = await registered();
    const device = newDeviceId();
    const res = await call('post', '/auth/verify-email', {
      headers: { 'x-device-id': device },
    }).send({ email: body.email, otp: code });
    expect(res.status).toBe(200);
    const data = dataOf<{
      accessToken: string;
      refreshToken?: string;
      user: { email: string };
    }>(res);
    expect(data.accessToken.split('.')).toHaveLength(3);
    expect(data.refreshToken).toBeUndefined();
    expect(refreshCookie(res)).toBeTruthy();
    expect(data.user.email).toBe(body.email);
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|pinHash/);

    expect(
      (await prisma.user.findUniqueOrThrow({ where: { id: user.id } }))
        .emailVerifiedAt
    ).not.toBeNull();
    expect(await redis.zcard(`devices:${user.id}`)).toBe(1);

    // The same device now logs in with no code.
    const login = await call('post', '/auth/login', {
      headers: { 'x-device-id': device },
    }).send({
      email: body.email,
      password: PASSWORD,
    });
    expect(login.status).toBe(200);
  });

  it('gives mobile the refresh token in the body and no cookie', async () => {
    const { body, code } = await registered();
    const res = await call('post', '/auth/verify-email', {
      headers: { 'x-app-surface': 'mobile' },
    }).send({ email: body.email, otp: code });
    expect(dataOf<{ refreshToken: string }>(res).refreshToken).toHaveLength(43);
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  it('counts wrong codes and locks after five', async () => {
    const { body, code } = await registered();
    const wrong = code === '000000' ? '111111' : '000000';
    const first = await call('post', '/auth/verify-email').send({
      email: body.email,
      otp: wrong,
    });
    expect(first.status).toBe(400);
    expect(errorCode(first)).toBe('OTP_INVALID');
    expect(
      (first.body as { error: { data?: unknown } }).error.data
    ).toMatchObject({
      remainingAttempts: 4,
    });
    for (let i = 0; i < 4; i += 1)
      await call('post', '/auth/verify-email').send({
        email: body.email,
        otp: wrong,
      });
    // The right code no longer works once the attempts are spent.
    const late = await call('post', '/auth/verify-email').send({
      email: body.email,
      otp: code,
    });
    expect(errorCode(late)).toBe('OTP_INVALID');
  });

  it('answers an unknown email and an already verified one exactly like a wrong code', async () => {
    const stranger = await call('post', '/auth/verify-email').send({
      email: 'nobody@example.test',
      otp: '123456',
    });
    const verified = await makeUser();
    const known = await call('post', '/auth/verify-email').send({
      email: verified.email,
      otp: '123456',
    });
    expect(stranger.status).toBe(400);
    expect(known.status).toBe(stranger.status);
    expect(known.body).toEqual(stranger.body);
  });

  it('resend sends a new code to an unverified account and says the same for everyone else', async () => {
    const { body, user, code } = await registered();
    await clearOtpCooldown(user.id, 'VERIFY_EMAIL');
    fakeEmail.outbox.length = 0;
    const real = await call('post', '/auth/resend-otp').send({
      email: body.email,
    });
    const verified = await makeUser();
    const other = await call('post', '/auth/resend-otp').send({
      email: verified.email,
    });
    const none = await call('post', '/auth/resend-otp').send({
      email: 'ghost@example.test',
    });
    expect([real.status, other.status, none.status]).toEqual([200, 200, 200]);
    expect(real.body).toEqual(none.body);
    expect(sentTo(body.email)).toHaveLength(1);
    expect(sentTo(verified.email)).toHaveLength(0);
    expect(lastCode()).not.toBe(code);
  });

  it('a second resend inside 60 seconds sends nothing but still answers 200', async () => {
    const { body } = await registered();
    fakeEmail.outbox.length = 0;
    const res = await call('post', '/auth/resend-otp').send({
      email: body.email,
    });
    expect(res.status).toBe(200);
    expect(fakeEmail.outbox).toHaveLength(0);
  });
});
