import { z } from 'zod';
import { AppError } from '../../common/errors';
import { assertOtp } from '../../common/utils/otp';
import type { Tx } from '../../config/prisma';
import { prisma } from '../../config/prisma';
import type { Prisma } from '../../generated/prisma/client';
import { queueSecurityAlert, sendOtpEmail } from '../auth';
import { deactivatePushToken, registerPushToken } from '../notifications';
import type { PushPlatform } from '../notifications';
import { profileSelect, toProfile, type Profile } from './users.profile';

// CONTRACTS section 9: public functions, the signatures the other modules code against.

/** What a P2P sender may see about a recipient. Never an email or phone number. */
export type UserHandle = {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
};

/** How other modules reach a user: for receipts and notifications. */
export type UserContact = {
  userId: string;
  email: string;
  phone: string;
  firstName: string;
  lastName: string;
  /** Review accounts must only ever reach the fake email and push providers. */
  isReviewSandbox: boolean;
};

const USERNAME = /^[a-z0-9]{3,20}$/;

/** `@name` or `name` is a username, anything with an `@` inside is an email. Null when it is neither. */
function handleFilter(raw: string): Prisma.UserWhereInput | null {
  const value = raw.trim().toLowerCase();
  if (value.startsWith('@'))
    return USERNAME.test(value.slice(1)) ? { username: value.slice(1) } : null;
  if (value.includes('@'))
    return z.email().safeParse(value).success ? { email: value } : null;
  return USERNAME.test(value) ? { username: value } : null;
}

/** Only ordinary, active, verified accounts can be paid: never staff (D-16), never a suspended or deleted user. */
const payable: Prisma.UserWhereInput = {
  role: 'USER',
  isSuspended: false,
  deletedAt: null,
  emailVerifiedAt: { not: null },
};

export async function findUserByHandle(
  tagOrEmail: string
): Promise<UserHandle | null> {
  const filter = handleFilter(tagOrEmail);
  if (!filter) return null;
  return prisma.user.findFirst({
    where: { ...payable, ...filter },
    select: { id: true, username: true, firstName: true, lastName: true },
  });
}

/** Throws NOT_FOUND for a deleted account, so nothing is ever sent to a tombstone address. */
export async function getUserContact(userId: string): Promise<UserContact> {
  const user = await prisma.user.findFirst({
    where: { id: userId, deletedAt: null },
    select: {
      id: true,
      email: true,
      phone: true,
      firstName: true,
      lastName: true,
      isReviewSandbox: true,
    },
  });
  if (!user) throw new AppError('NOT_FOUND', 'Account not found');
  return {
    userId: user.id,
    email: user.email,
    phone: user.phone,
    firstName: user.firstName,
    lastName: user.lastName,
    isReviewSandbox: user.isReviewSandbox,
  };
}

/** Called by the kyc module inside its own transaction, so the tier and the verification commit together. */
export async function setKycTier(
  userId: string,
  tier: 0 | 1 | 2,
  tx: Tx
): Promise<void> {
  const { count } = await tx.user.updateMany({
    where: { id: userId, deletedAt: null },
    data: { kycTier: tier },
  });
  if (count === 0) throw new AppError('NOT_FOUND', 'Account not found');
}

export async function getProfile(userId: string): Promise<Profile> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: profileSelect,
  });
  if (!user) throw new AppError('NOT_FOUND', 'Account not found');
  return toProfile(user);
}

export type ProfileChanges = {
  firstName?: string;
  lastName?: string;
  phone?: string;
  dateOfBirth?: string;
};

/**
 * A phone change needs a code emailed to the account (there is no SMS provider). Nothing is
 * applied until the code is right, so a half-confirmed request never changes only some fields.
 */
export async function updateProfile(
  userId: string,
  changes: ProfileChanges,
  otp: string | undefined
): Promise<Profile> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      firstName: true,
      phone: true,
      isReviewSandbox: true,
    },
  });
  if (!user) throw new AppError('NOT_FOUND', 'Account not found');

  const phoneChanged =
    changes.phone !== undefined && changes.phone !== user.phone;
  if (phoneChanged) {
    const taken = await prisma.user.findUnique({
      where: { phone: changes.phone },
      select: { id: true },
    });
    // Checked before the code is sent or spent: a taken number must not burn a code.
    if (taken)
      throw new AppError(
        'CONFLICT',
        'This phone number is already registered',
        [{ field: 'phone', message: 'This phone number is already registered' }]
      );
    if (!otp) {
      await sendOtpEmail(user, 'VERIFY_EMAIL', 'PHONE_CHANGE');
      throw new AppError(
        'OTP_REQUIRED',
        'We emailed you a code to confirm the new number',
        undefined,
        {
          field: 'phone',
        }
      );
    }
    // VERIFY_EMAIL is free after signup: the auth module refuses it for a verified account.
    await assertOtp(userId, 'VERIFY_EMAIL', otp);
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(changes.firstName !== undefined && { firstName: changes.firstName }),
      ...(changes.lastName !== undefined && { lastName: changes.lastName }),
      ...(phoneChanged && { phone: changes.phone }),
      ...(changes.dateOfBirth !== undefined && {
        dateOfBirth: new Date(`${changes.dateOfBirth}T00:00:00.000Z`),
      }),
    },
    select: profileSelect,
  });
  if (phoneChanged)
    await queueSecurityAlert(
      userId,
      'PHONE_CHANGED',
      'Your phone number was changed',
      'The phone number on your Wallecta account was just changed. If this was not you, reset your password and contact support.'
    );
  return toProfile(updated);
}

export type LookupResult = { username: string; displayName: string };

/**
 * For the "send money" screen: enough to confirm the right person (username, first name and last
 * initial), nothing that identifies them elsewhere. A review account only finds review accounts
 * and everyone else never finds them (D-03): the two groups cannot pay each other.
 */
export async function lookupUser(
  requester: { isReviewSandbox: boolean },
  query: string
): Promise<LookupResult> {
  const filter = handleFilter(query);
  const user = filter
    ? await prisma.user.findFirst({
        where: {
          ...payable,
          ...filter,
          isReviewSandbox: requester.isReviewSandbox,
        },
        select: { username: true, firstName: true, lastName: true },
      })
    : null;
  if (!user)
    throw new AppError('NOT_FOUND', 'No Wallecta account matches that');
  const initial = [...user.lastName][0]?.toUpperCase() ?? '';
  return {
    username: user.username,
    displayName: initial ? `${user.firstName} ${initial}.` : user.firstName,
  };
}

export async function removePushToken(token: string): Promise<void> {
  await deactivatePushToken(token);
}

export async function savePushToken(
  userId: string,
  token: string,
  platform: PushPlatform
): Promise<void> {
  await registerPushToken(userId, token, platform);
}
