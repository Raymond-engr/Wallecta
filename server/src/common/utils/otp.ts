import { randomInt } from 'node:crypto';
import { redis } from '../../config/redis';
import { AppError } from '../errors';
import { keyedHash, safeEqual } from './crypto';

export type OtpPurpose =
  | 'VERIFY_EMAIL'
  | 'PASSWORD_RESET'
  | 'LOGIN_DEVICE'
  | 'WITHDRAWAL'
  | 'CRYPTO_PAYOUT';

const TTL_SECONDS = 10 * 60;
const MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_SECONDS = 60;

const codeKey = (userId: string, purpose: OtpPurpose) =>
  `otp:code:${purpose}:${userId}`;
const attemptsKey = (userId: string, purpose: OtpPurpose) =>
  `otp:attempts:${purpose}:${userId}`;
const cooldownKey = (userId: string, purpose: OtpPurpose) =>
  `otp:cooldown:${purpose}:${userId}`;

const hashCode = (userId: string, purpose: OtpPurpose, code: string) =>
  keyedHash('otp', `${purpose}:${userId}:${code}`);

/**
 * Creates a 6-digit code, stores only a keyed hash for 10 minutes and returns the
 * plain code for the caller to deliver. A second call inside 60 s is RATE_LIMITED.
 */
export async function issueOtp(
  userId: string,
  purpose: OtpPurpose
): Promise<string> {
  const allowed = await redis.set(
    cooldownKey(userId, purpose),
    '1',
    'EX',
    RESEND_COOLDOWN_SECONDS,
    'NX'
  );
  if (allowed === null) {
    const wait = Math.max(await redis.ttl(cooldownKey(userId, purpose)), 1);
    throw new AppError(
      'RATE_LIMITED',
      `Wait ${wait} seconds before asking for another code`,
      undefined,
      {
        retryAfterSeconds: wait,
      }
    );
  }
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
  await redis
    .multi()
    .set(
      codeKey(userId, purpose),
      hashCode(userId, purpose, code),
      'EX',
      TTL_SECONDS
    )
    .del(attemptsKey(userId, purpose))
    .exec();
  return code;
}

/** Consumes the code on success. The attempt is counted before the comparison, so parallel guesses cannot beat the limit. */
export async function assertOtp(
  userId: string,
  purpose: OtpPurpose,
  code: string
): Promise<void> {
  const results = await redis
    .multi()
    .incr(attemptsKey(userId, purpose))
    .expire(attemptsKey(userId, purpose), TTL_SECONDS, 'NX')
    .exec();
  const attempts = Number(results?.[0]?.[1] ?? MAX_ATTEMPTS + 1);

  if (attempts > MAX_ATTEMPTS) {
    await redis.del(codeKey(userId, purpose));
    throw new AppError(
      'OTP_INVALID',
      'Too many wrong codes. Ask for a new one'
    );
  }
  const stored = await redis.get(codeKey(userId, purpose));
  if (!stored || !safeEqual(stored, hashCode(userId, purpose, code))) {
    throw new AppError('OTP_INVALID', undefined, undefined, {
      remainingAttempts: MAX_ATTEMPTS - attempts,
    });
  }
  // Parallel requests can all have read the code. Only the one that removes it may use it.
  if ((await redis.del(codeKey(userId, purpose))) !== 1)
    throw new AppError('OTP_INVALID');
  await redis.del(attemptsKey(userId, purpose));
}
