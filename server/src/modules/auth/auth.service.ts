import { randomInt } from 'node:crypto';
import { AppError, type FieldError } from '../../common/errors';
import { assertOtp } from '../../common/utils/otp';
import { prisma } from '../../config/prisma';
import { type Prisma, type Role } from '../../generated/prisma/client';
import { createWallet } from '../wallet';
import { isKnownDevice, rememberDevice } from './auth.devices';
import { sendOtpEmail } from './auth.mail';
import { hashSecret, verifySecret } from './auth.password';
import type { RegisterInput } from './auth.schema';
import {
  createSession,
  revokeAllSessions,
  rotateRefreshToken,
  type Surface,
} from './auth.sessions';
import type { TokenPair } from './auth.tokens';

export type AuthUser = {
  id: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  phone: string;
  role: Role;
  kycTier: number;
  referralCode: string;
  hasPin: boolean;
};

const authUserSelect = {
  id: true,
  firstName: true,
  lastName: true,
  username: true,
  email: true,
  phone: true,
  role: true,
  kycTier: true,
  referralCode: true,
  pinHash: true,
} satisfies Prisma.UserSelect;

type UserRow = Prisma.UserGetPayload<{ select: typeof authUserSelect }>;

const toAuthUser = ({ pinHash, ...user }: UserRow): AuthUser => ({
  ...user,
  hasPin: pinHash !== null,
});

// No 0, O, 1 or I: a code read out loud or typed from a screenshot should not be ambiguous.
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomReferralCode(): string {
  let code = '';
  for (let i = 0; i < 8; i += 1)
    code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return code;
}

async function freeReferralCode(): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = randomReferralCode();
    const taken = await prisma.user.findUnique({
      where: { referralCode: code },
      select: { id: true },
    });
    if (!taken) return code;
  }
  throw new AppError('INTERNAL_ERROR');
}

/**
 * Only what the unique constraints force the form to say ("this email is taken") is revealed,
 * and only here. Login, resend and password reset never confirm that an address exists.
 */
async function assertNothingTaken(input: RegisterInput): Promise<void> {
  const rows = await prisma.user.findMany({
    where: {
      OR: [
        { email: input.email },
        { username: input.username },
        { phone: input.phone },
      ],
    },
    select: { email: true, username: true, phone: true },
  });
  const details = [
    rows.some((r) => r.email === input.email) && {
      field: 'email',
      message: 'This email is already registered',
    },
    rows.some((r) => r.username === input.username) && {
      field: 'username',
      message: 'This username is taken',
    },
    rows.some((r) => r.phone === input.phone) && {
      field: 'phone',
      message: 'This phone number is already registered',
    },
  ].filter((detail): detail is FieldError => detail !== false);
  if (details.length > 0)
    throw new AppError('CONFLICT', 'Some details are already in use', details);
}

async function findReferrer(code: string | undefined): Promise<string | null> {
  if (!code) return null;
  const referrer = await prisma.user.findFirst({
    where: { referralCode: code, deletedAt: null },
    select: { id: true },
  });
  if (!referrer)
    throw new AppError('VALIDATION_ERROR', undefined, [
      { field: 'referralCode', message: 'This referral code is not valid' },
    ]);
  return referrer.id;
}

export async function register(
  input: RegisterInput
): Promise<{ email: string; otpSent: boolean }> {
  await assertNothingTaken(input);
  const referredById = await findReferrer(input.referralCode);
  const [passwordHash, referralCode] = await Promise.all([
    hashSecret(input.password),
    freeReferralCode(),
  ]);

  // The user and the wallet are one unit: a user without a wallet cannot do anything.
  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        firstName: input.firstName,
        lastName: input.lastName,
        username: input.username,
        phone: input.phone,
        email: input.email,
        passwordHash,
        referralCode,
        ...(referredById && { referredById }),
      },
      select: { id: true, email: true, firstName: true },
    });
    await createWallet(created.id, tx);
    return created;
  });

  const otpSent = await sendOtpEmail(
    { ...user, isReviewSandbox: false },
    'VERIFY_EMAIL'
  );
  return { email: user.email, otpSent };
}

const wrongCode = () => new AppError('OTP_INVALID');

async function startSession(
  user: { id: string; role: Role },
  surface: Surface
): Promise<TokenPair> {
  const { sessionId, refreshToken } = await createSession(user.id, surface);
  return { userId: user.id, role: user.role, sessionId, refreshToken };
}

export async function verifyEmail(
  email: string,
  code: string,
  context: { surface: Surface; deviceId: string | undefined }
): Promise<{ pair: TokenPair; user: AuthUser }> {
  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      ...authUserSelect,
      emailVerifiedAt: true,
      isSuspended: true,
      deletedAt: true,
      isReviewSandbox: true,
    },
  });
  // One answer for "no such account", "already verified" and "wrong code".
  if (!user || user.deletedAt || user.emailVerifiedAt) throw wrongCode();
  await assertOtp(user.id, 'VERIFY_EMAIL', code);
  await prisma.user.updateMany({
    where: { id: user.id, emailVerifiedAt: null },
    data: { emailVerifiedAt: new Date() },
  });
  if (user.isSuspended) throw new AppError('ACCOUNT_SUSPENDED');
  if (context.deviceId) await rememberDevice(user.id, context.deviceId);
  return {
    pair: await startSession(user, context.surface),
    user: toAuthUser(user),
  };
}

/** Always succeeds from the caller's side: an attacker learns nothing about which emails exist. */
export async function resendVerification(email: string): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      email: true,
      firstName: true,
      isReviewSandbox: true,
      emailVerifiedAt: true,
      deletedAt: true,
    },
  });
  if (!user || user.deletedAt || user.emailVerifiedAt) return;
  await sendOtpEmail(user, 'VERIFY_EMAIL');
}

export async function login(
  input: { email: string; password: string },
  context: {
    surface: Surface;
    deviceId: string | undefined;
    otp: string | undefined;
  }
): Promise<{ pair: TokenPair; user: AuthUser }> {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    select: {
      ...authUserSelect,
      passwordHash: true,
      emailVerifiedAt: true,
      isSuspended: true,
      deletedAt: true,
      isReviewSandbox: true,
    },
  });
  const passwordOk = await verifySecret(user?.passwordHash, input.password);
  if (!user || !passwordOk)
    throw new AppError('UNAUTHORIZED', 'Email or password is incorrect');
  // Only after the password is right: these answers must not work as an account finder.
  if (user.deletedAt || user.isSuspended)
    throw new AppError('ACCOUNT_SUSPENDED');
  if (!user.emailVerifiedAt) {
    await sendOtpEmail(user, 'VERIFY_EMAIL');
    throw new AppError('EMAIL_NOT_VERIFIED');
  }

  // The review account is shared and its mailbox is not ours to read, so it skips the device check.
  if (!user.isReviewSandbox) await checkDevice(user, context);

  return {
    pair: await startSession(user, context.surface),
    user: toAuthUser(user),
  };
}

async function checkDevice(
  user: {
    id: string;
    email: string;
    firstName: string;
    isReviewSandbox: boolean;
  },
  context: { deviceId: string | undefined; otp: string | undefined }
): Promise<void> {
  const { deviceId, otp } = context;
  if (!deviceId)
    throw new AppError(
      'VALIDATION_ERROR',
      'The x-device-id header is required',
      [{ field: 'x-device-id', message: 'Send the id this device keeps' }]
    );
  if (await isKnownDevice(user.id, deviceId)) return;
  if (!otp) {
    await sendOtpEmail(user, 'LOGIN_DEVICE');
    throw new AppError(
      'OTP_REQUIRED',
      'We emailed you a code to confirm this device',
      undefined,
      {
        reason: 'NEW_DEVICE',
      }
    );
  }
  await assertOtp(user.id, 'LOGIN_DEVICE', otp);
  await rememberDevice(user.id, deviceId);
}

/** Rotates the refresh token. The user is re-checked, so a suspension takes effect at the next refresh at the latest. */
export async function refresh(presented: string): Promise<TokenPair> {
  const rotation = await rotateRefreshToken(presented);
  const user = await prisma.user.findUnique({
    where: { id: rotation.userId },
    select: { id: true, role: true, isSuspended: true, deletedAt: true },
  });
  if (!user || user.deletedAt) {
    await revokeAllSessions(rotation.userId);
    throw new AppError(
      'UNAUTHORIZED',
      'Your session has expired. Sign in again'
    );
  }
  if (user.isSuspended) {
    await revokeAllSessions(user.id);
    throw new AppError('ACCOUNT_SUSPENDED');
  }
  return {
    userId: user.id,
    role: user.role,
    sessionId: rotation.sessionId,
    refreshToken: rotation.refreshToken,
  };
}
