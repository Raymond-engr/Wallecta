import type { Tx } from '../../config/prisma';
import { notImplemented } from '../../common/utils/not-implemented';

// CONTRACTS section 9. Typed stubs: the users agent replaces every body and keeps every signature.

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
};

export const findUserByHandle: (
  tagOrEmail: string
) => Promise<UserHandle | null> = () =>
  notImplemented('users.findUserByHandle');

export const getUserContact: (userId: string) => Promise<UserContact> = () =>
  notImplemented('users.getUserContact');

export const setKycTier: (
  userId: string,
  tier: 0 | 1 | 2,
  tx: Tx
) => Promise<void> = () => notImplemented('users.setKycTier');
