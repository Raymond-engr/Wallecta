import type { Prisma, Role } from '../../generated/prisma/client';

export const profileSelect = {
  id: true,
  firstName: true,
  lastName: true,
  username: true,
  email: true,
  phone: true,
  dateOfBirth: true,
  role: true,
  kycTier: true,
  referralCode: true,
  pinHash: true,
  pinLockedUntil: true,
  emailVerifiedAt: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

type ProfileRow = Prisma.UserGetPayload<{ select: typeof profileSelect }>;

export type Profile = {
  id: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  phone: string;
  dateOfBirth: string | null;
  role: Role;
  kycTier: number;
  referralCode: string;
  hasPin: boolean;
  pinLockedUntil: string | null;
  emailVerified: boolean;
  createdAt: string;
};

/** Never includes a hash, a counter or a flag that is only for staff. */
export function toProfile(user: ProfileRow): Profile {
  const lockedUntil =
    user.pinLockedUntil && user.pinLockedUntil > new Date()
      ? user.pinLockedUntil.toISOString()
      : null;
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    username: user.username,
    email: user.email,
    phone: user.phone,
    dateOfBirth: user.dateOfBirth?.toISOString().slice(0, 10) ?? null,
    role: user.role,
    kycTier: user.kycTier,
    referralCode: user.referralCode,
    hasPin: user.pinHash !== null,
    pinLockedUntil: lockedUntil,
    emailVerified: user.emailVerifiedAt !== null,
    createdAt: user.createdAt.toISOString(),
  };
}
