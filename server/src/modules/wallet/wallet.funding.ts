import { AppError } from '../../common/errors';
import { alertOps } from '../../common/utils/telegram';
import { newReference } from '../../common/utils/reference';
import {} from '../../config/logger';
import { prisma } from '../../config/prisma';
import { type Prisma, type Transaction } from '../../generated/prisma/client';
import {} from '../../queues';
import { getPaymentsProvider } from '../../providers/payments';
import type { VerifiedTransaction } from '../../providers/payments/types';
import {} from './wallet.constants';
import {} from './wallet.events';
import { getUserFacts } from './wallet.accounts';
import { DEDICATED_CHANNEL, fundingFee } from './wallet.funding.fees';
import {} from './wallet.ledger';
import { assertFundingAllowed } from './wallet.limits';
import {} from './wallet.revenue';
import {
  getDedicatedFundingFee,
  getFundingFeeRule,
  getMinFunding,
} from './wallet.settings';
import { openCredit } from './wallet.service';
import { creditVerifiedDeposit, type CreditOptions } from './wallet.deposit';
import { settleTransaction } from './wallet.settlement';

const naira = (value: Prisma.Decimal) => value.toFixed(2);

export async function estimateFundingFee(amount: Prisma.Decimal) {
  const [rule, dedicatedFee] = await Promise.all([
    getFundingFeeRule(),
    getDedicatedFundingFee(),
  ]);
  return {
    card: fundingFee({ amount, channel: 'card', rule, dedicatedFee }),
    dedicatedAccount: dedicatedFee,
  };
}

/** Starts a Paystack checkout for a deposit. The fee is worked out when the money arrives, because it depends on the channel. */
export async function initializeFunding(args: {
  userId: string;
  email: string;
  amount: Prisma.Decimal;
  idempotencyKey: string;
  callbackUrl?: string;
}): Promise<{
  transaction: Transaction;
  authorizationUrl: string;
  accessCode: string;
  estimatedFeeNgn: Prisma.Decimal;
}> {
  const facts = await getUserFacts(args.userId);
  if (!facts) throw new AppError('NOT_FOUND', 'User not found');
  const min = await getMinFunding();
  if (args.amount.lt(min))
    throw new AppError(
      'VALIDATION_ERROR',
      `The smallest amount is ₦${naira(min)}`,
      [{ field: 'amount', message: `At least ₦${naira(min)}` }]
    );
  await prisma.$transaction((db) =>
    assertFundingAllowed(db, args.userId, facts.kycTier, args.amount)
  );

  const transaction = await openCredit({
    userId: args.userId,
    category: 'DEPOSIT',
    amount: args.amount,
    providerName: 'paystack',
    idempotencyKey: args.idempotencyKey,
  });
  const estimatedFeeNgn = (await estimateFundingFee(args.amount)).card;
  const stored = transaction.metadata as {
    authorizationUrl?: string;
    accessCode?: string;
  } | null;
  if (stored?.authorizationUrl && stored.accessCode)
    return {
      transaction,
      authorizationUrl: stored.authorizationUrl,
      accessCode: stored.accessCode,
      estimatedFeeNgn,
    };
  if (transaction.status !== 'PENDING')
    throw new AppError('CONFLICT', 'This funding request is already finished');

  const provider = getPaymentsProvider({ sandbox: facts.isReviewSandbox });
  try {
    const started = await provider.initializeCheckout({
      email: args.email,
      amount: args.amount,
      reference: transaction.reference,
      callbackUrl: args.callbackUrl,
    });
    const updated = await prisma.transaction.update({
      where: { id: transaction.id },
      data: {
        metadata: {
          authorizationUrl: started.authorizationUrl,
          accessCode: started.accessCode,
        },
      },
    });
    return {
      transaction: updated,
      authorizationUrl: started.authorizationUrl,
      accessCode: started.accessCode,
      estimatedFeeNgn,
    };
  } catch (error) {
    // A vendor "no" means no checkout exists: close the request. Anything else may have started one: leave it to the sweeper.
    if (error instanceof AppError && error.code === 'PROVIDER_REJECTED')
      await settleTransaction(transaction.id, {
        status: 'failed',
        reason: error.message,
      });
    throw error;
  }
}

/** Asks Paystack what happened to a deposit and applies it. Safe to call as often as wanted. */
export async function verifyDeposit(
  deposit: Transaction,
  opts: CreditOptions = {}
): Promise<Transaction> {
  // A closed deposit is still asked about: a payment that lands after we gave up must reach a person.
  if (deposit.status === 'SUCCESS' || deposit.status === 'REFUNDED')
    return deposit;
  const facts = await getUserFacts(deposit.userId);
  const provider = getPaymentsProvider({
    sandbox: facts?.isReviewSandbox ?? false,
  });
  // A dedicated-account payment has no checkout of ours: Paystack knows only its own reference.
  const { paystackReference } = (deposit.metadata ?? {}) as {
    paystackReference?: string;
  };
  const verified = await provider.verifyTransaction(
    paystackReference ?? deposit.reference
  );
  if (verified.status === 'success')
    return (await creditVerifiedDeposit(deposit, verified, opts)).transaction;
  if (verified.status === 'failed' && deposit.status !== 'FAILED')
    return settleTransaction(deposit.id, {
      status: 'failed',
      reason: 'The payment failed',
    });
  return deposit;
}

/**
 * Money paid into a user's dedicated account. There is no checkout to match, so the deposit is
 * created here, keyed by Paystack's own payment id so a repeated webhook finds the same row.
 */
export async function receiveDedicatedPayment(
  verified: VerifiedTransaction
): Promise<'handled' | 'ignored'> {
  if (verified.status !== 'success') return 'ignored';
  const account = await prisma.virtualBankAccount.findFirst({
    where: {
      isActive: true,
      OR: [
        ...(verified.receiverAccountNumber
          ? [{ accountNumber: verified.receiverAccountNumber }]
          : []),
        ...(verified.customerCode
          ? [{ providerRef: verified.customerCode }]
          : []),
      ],
    },
  });
  if (!account) {
    await alertOps(
      'Money arrived in a dedicated account we cannot match to a user',
      [
        `paystack payment: ${verified.providerRef}`,
        `amount: ₦${naira(verified.amount)}`,
      ],
      `dva-unmatched-${verified.providerRef}`
    );
    return 'ignored';
  }
  const deposit = await openCredit({
    userId: account.userId,
    category: 'DEPOSIT',
    amount: verified.amount,
    providerName: 'paystack',
    reference: newReference(),
    idempotencyKey: `paystack:${verified.providerRef}`,
    metadata: {
      channel: DEDICATED_CHANNEL,
      paystackReference: verified.reference,
    },
  });
  await creditVerifiedDeposit(deposit, verified);
  return 'handled';
}
