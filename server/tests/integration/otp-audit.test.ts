import { randomUUID } from 'node:crypto';
import { afterAll, expect, it } from 'vitest';
import { AppError } from '../../src/common/errors';
import { writeAudit } from '../../src/common/utils/audit';
import { assertOtp, issueOtp } from '../../src/common/utils/otp';
import { disconnectPrisma, prisma } from '../../src/config/prisma';
import { disconnectRedis, redis } from '../../src/config/redis';
import { createUser, deleteUsers } from '../helpers/factories';
import { describeIntegration } from '../helpers/infra';

const actorIds: string[] = [];

afterAll(async () => {
  await deleteUsers(actorIds);
  await disconnectPrisma();
  await disconnectRedis();
});

describeIntegration('OTP', () => {
  it('issues a 6 digit code, stores only a hash, and consumes it once', async () => {
    const userId = randomUUID();
    const code = await issueOtp(userId, 'VERIFY_EMAIL');
    expect(code).toMatch(/^\d{6}$/);
    expect(await redis.get(`otp:code:VERIFY_EMAIL:${userId}`)).not.toContain(
      code
    );

    await expect(
      assertOtp(userId, 'VERIFY_EMAIL', code)
    ).resolves.toBeUndefined();
    await expect(assertOtp(userId, 'VERIFY_EMAIL', code)).rejects.toMatchObject(
      { code: 'OTP_INVALID' }
    );
  });

  it('does not accept a code for another purpose or user', async () => {
    const userId = randomUUID();
    const code = await issueOtp(userId, 'WITHDRAWAL');
    await expect(assertOtp(userId, 'VERIFY_EMAIL', code)).rejects.toMatchObject(
      { code: 'OTP_INVALID' }
    );
    await expect(
      assertOtp(randomUUID(), 'WITHDRAWAL', code)
    ).rejects.toMatchObject({ code: 'OTP_INVALID' });
    await expect(
      assertOtp(userId, 'WITHDRAWAL', code)
    ).resolves.toBeUndefined();
  });

  it('counts wrong guesses and locks the code after 5, even for the right one', async () => {
    const userId = randomUUID();
    const code = await issueOtp(userId, 'PASSWORD_RESET');
    const wrong = code === '000000' ? '111111' : '000000';
    for (let i = 4; i >= 0; i -= 1) {
      await expect(
        assertOtp(userId, 'PASSWORD_RESET', wrong)
      ).rejects.toMatchObject({
        code: 'OTP_INVALID',
        data: { remainingAttempts: i },
      });
    }
    await expect(
      assertOtp(userId, 'PASSWORD_RESET', code)
    ).rejects.toMatchObject({ code: 'OTP_INVALID' });
  });

  it('parallel wrong guesses cannot exceed the attempt limit', async () => {
    const userId = randomUUID();
    const code = await issueOtp(userId, 'LOGIN_DEVICE');
    const wrong = code === '000000' ? '111111' : '000000';
    await Promise.allSettled(
      Array.from({ length: 12 }, () => assertOtp(userId, 'LOGIN_DEVICE', wrong))
    );
    await expect(
      assertOtp(userId, 'LOGIN_DEVICE', code)
    ).rejects.toBeInstanceOf(AppError);
  });

  it('parallel right guesses use the code once', async () => {
    const userId = randomUUID();
    const code = await issueOtp(userId, 'WITHDRAWAL');
    const results = await Promise.allSettled(
      Array.from({ length: 5 }, () => assertOtp(userId, 'WITHDRAWAL', code))
    );
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
  });

  it('asks for a wait when a code is requested twice inside 60 seconds', async () => {
    const userId = randomUUID();
    await issueOtp(userId, 'VERIFY_EMAIL');
    await expect(issueOtp(userId, 'VERIFY_EMAIL')).rejects.toMatchObject({
      code: 'RATE_LIMITED',
    });
    await expect(issueOtp(userId, 'PASSWORD_RESET')).resolves.toMatch(
      /^\d{6}$/
    );
  });
});

async function newActor(): Promise<string> {
  const actor = await createUser();
  actorIds.push(actor.id);
  return actor.id;
}

describeIntegration('writeAudit', () => {
  it('writes the row inside the caller transaction', async () => {
    const entityId = randomUUID();
    const actorId = await newActor();
    await prisma.$transaction((tx) =>
      writeAudit(tx, {
        actorId,
        action: 'settings.update',
        entityType: 'SystemSetting',
        entityId,
        reason: '  raising the payout limit  ',
        before: { value: 200000 },
        after: { value: 250000 },
      })
    );
    const row = await prisma.auditLog.findFirstOrThrow({ where: { entityId } });
    expect(row.reason).toBe('raising the payout limit');
    expect(row.after).toEqual({ value: 250000 });
  });

  it('leaves no row when the transaction rolls back', async () => {
    const entityId = randomUUID();
    const actorId = await newActor();
    await expect(
      prisma.$transaction(async (tx) => {
        await writeAudit(tx, {
          actorId,
          action: 'x',
          entityType: 'T',
          entityId,
          reason: 'because',
        });
        throw new Error('later step failed');
      })
    ).rejects.toThrow('later step failed');
    expect(await prisma.auditLog.count({ where: { entityId } })).toBe(0);
  });

  it('refuses a blank reason', async () => {
    const actorId = await newActor();
    await expect(
      prisma.$transaction((tx) =>
        writeAudit(tx, {
          actorId,
          action: 'x',
          entityType: 'T',
          entityId: randomUUID(),
          reason: '   ',
        })
      )
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });
});
