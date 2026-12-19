import { AppError } from '../../common/errors';
import { redis } from '../../config/redis';
import { prisma } from '../../config/prisma';
import type { VirtualBankAccount } from '../../generated/prisma/client';
import { getPaymentsProvider } from '../../providers/payments';
import { getUserContact } from '../users';
import { getUserFacts } from './wallet.accounts';

export const getVirtualAccount = (userId: string) =>
  prisma.virtualBankAccount.findFirst({
    where: { userId, isActive: true },
    orderBy: { createdAt: 'asc' },
  });

/**
 * One dedicated account per user, Tier 1 and up. Asking again returns the same account. The vendor
 * call runs outside any database transaction, behind a short Redis lock so two taps cannot ask
 * Paystack for two accounts.
 */
export async function ensureVirtualAccount(
  userId: string
): Promise<VirtualBankAccount> {
  const existing = await getVirtualAccount(userId);
  if (existing) return existing;
  const facts = await getUserFacts(userId);
  if (!facts) throw new AppError('NOT_FOUND', 'User not found');
  if (facts.kycTier < 1)
    throw new AppError(
      'KYC_TIER_REQUIRED',
      'Tier 1 verification is required for a dedicated account',
      [{ field: 'kycTier', message: 'Tier 1 required' }],
      { requiredTier: 1, currentTier: facts.kycTier }
    );

  const lockKey = `wallet:dva:${userId}`;
  const locked = await redis.set(lockKey, '1', 'EX', 60, 'NX');
  if (!locked)
    throw new AppError(
      'CONFLICT',
      'Your account is being created. Try again in a moment'
    );
  try {
    const again = await getVirtualAccount(userId);
    if (again) return again;
    const contact = await getUserContact(userId);
    const created = await getPaymentsProvider({
      sandbox: facts.isReviewSandbox,
    }).createDedicatedAccount({
      userId,
      email: contact.email,
      firstName: contact.firstName,
      lastName: contact.lastName,
      phone: contact.phone,
    });
    const stored = await prisma.virtualBankAccount.upsert({
      where: { accountNumber: created.accountNumber },
      update: {},
      create: {
        userId,
        bankName: created.bankName,
        accountNumber: created.accountNumber,
        accountName: created.accountName,
        providerRef: created.providerRef,
      },
    });
    // An account number already stored for someone else is a vendor mistake: never hand it out.
    if (stored.userId !== userId)
      throw new AppError(
        'INTERNAL_ERROR',
        'The vendor reused an account number'
      );
    return stored;
  } finally {
    await redis.del(lockKey);
  }
}
