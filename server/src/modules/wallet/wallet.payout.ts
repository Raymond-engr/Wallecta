import { AppError } from '../../common/errors';
import { writeAudit } from '../../common/utils/audit';
import { toMoneyString } from '../../common/utils/money';
import { alertOps } from '../../common/utils/telegram';
import { features } from '../../config/features';
import { logger } from '../../config/logger';
import { prisma } from '../../config/prisma';
import type {
  Transaction,
  TransactionStatus,
} from '../../generated/prisma/client';
import { JOBS, QUEUES, enqueue } from '../../queues';
import { getPaymentsProvider } from '../../providers/payments';
import type { ProviderOutcome } from '../../providers/types';
import { getUserFacts } from './wallet.accounts';
import { bankNameFor } from './wallet.banks';
import { announceEnded, announceQueued } from './wallet.payout.notify';
import { notifyWalletChange } from './wallet.events';
import { REQUERY_FIRST_MS } from './wallet.constants';
import { payoutCost } from './wallet.payout.fees';
import { registerStatusResolver } from './wallet.resolvers';
import { reread } from './wallet.rows';
import { reserveDebit } from './wallet.service';
import {
  getAutoPayoutLimit,
  getMinWithdrawal,
  getPayoutCostRule,
  getWithdrawalFee,
} from './wallet.settings';
import {
  moveToProcessing,
  settleTransaction,
  type SettleOptions,
} from './wallet.settlement';
import type { BankPayoutRequest, StatusResolver } from './wallet.types';

/** Paystack's own ceiling for one transfer. */
const MAX_PAYOUT_NGN = '10000000';

/** Settles a payout answer, then tells the user and ops when it ended. Every payout path settles through here. */
export async function settlePayout(
  transactionId: string,
  outcome: ProviderOutcome,
  opts: SettleOptions = {}
): Promise<Transaction> {
  const before = await prisma.transaction.findUnique({
    where: { id: transactionId },
  });
  const after = await settleTransaction(transactionId, outcome, opts);
  if (before && before.status !== after.status) await announceEnded(after);
  return after;
}

/** Asks again soon about a payout still in flight, without waiting for the next sweep. The sweeper stays the safety net. */
async function scheduleRequery(t: Transaction): Promise<void> {
  if (t.status !== 'PROCESSING') return;
  await enqueue(
    QUEUES.settlement,
    JOBS.settlement.requery,
    { transactionId: t.id },
    { delay: REQUERY_FIRST_MS, jobId: `requery-${t.id}` }
  ).catch((error: unknown) =>
    logger.warn('Could not schedule a payout re-query', {
      message: error instanceof Error ? error.message : 'unknown',
    })
  );
}

/** Creates the recipient, wins PROCESSING, calls Paystack once, settles. Only the caller that wins `from -> PROCESSING` sends. */
async function runPayout(
  t: Transaction,
  from: TransactionStatus
): Promise<Transaction> {
  const withdrawal = await prisma.withdrawal.findUniqueOrThrow({
    where: { transactionId: t.id },
  });
  const facts = await getUserFacts(t.userId);
  const provider = getPaymentsProvider({
    sandbox: facts?.isReviewSandbox ?? false,
  });
  let recipientCode = withdrawal.recipientCode;
  if (!recipientCode) {
    try {
      ({ recipientCode } = await provider.createTransferRecipient({
        bankCode: withdrawal.bankCode,
        accountNumber: withdrawal.accountNumber,
        accountName: withdrawal.accountName,
      }));
      await prisma.withdrawal.update({
        where: { id: withdrawal.id },
        data: { recipientCode },
      });
    } catch (error) {
      // No money has moved. A vendor "no" ends the payout; anything else waits for the sweeper to start it again.
      if (error instanceof AppError && error.code === 'PROVIDER_REJECTED')
        return settlePayout(t.id, { status: 'failed', reason: error.message });
      logger.warn(
        'Could not create a payout recipient. It will be tried again',
        {
          reference: t.reference,
        }
      );
      return reread(prisma, t.id);
    }
  }
  if (!(await moveToProcessing(t.id, [from]))) return reread(prisma, t.id);
  const outcome = await provider.transfer({
    reference: t.reference,
    amount: t.amountNgn,
    bankCode: withdrawal.bankCode,
    accountNumber: withdrawal.accountNumber,
    accountName: withdrawal.accountName,
    recipientCode,
    reason: 'Wallecta withdrawal',
  });
  const settled = await settlePayout(t.id, outcome);
  await scheduleRequery(settled);
  return settled;
}

/** Auto or manual: automatic only while FEATURE_AUTO_BANK_PAYOUTS is on and the amount is within the limit. */
export async function dispatchPayout(t: Transaction): Promise<Transaction> {
  const limit = await getAutoPayoutLimit();
  if (features.autoBankPayouts && t.amountNgn.lte(limit))
    return runPayout(t, 'PENDING');
  const { count } = await prisma.transaction.updateMany({
    where: { id: t.id, status: 'PENDING' },
    data: { status: 'PENDING_MANUAL_PAYOUT' },
  });
  if (count === 1) {
    await alertOps(
      'A withdrawal is waiting for approval',
      [`reference: ${t.reference}`, `amount: ₦${toMoneyString(t.amountNgn)}`],
      `payout-review-${t.id}`
    );
    await notifyWalletChange([{ userId: t.userId, transactionId: t.id }]);
  }
  return reread(prisma, t.id);
}

/**
 * The one pipeline for every bank payout. The wallet pays `amount` plus the withdrawal fee, so a
 * gift card or crypto sale must credit the wallet first and pass `amount` net of that fee.
 * A retry with the same key returns the same transaction and carries on from where it stopped.
 */
export async function requestBankPayout(
  args: BankPayoutRequest
): Promise<Transaction> {
  const { userId, amount, bank, source } = args;
  const facts = await getUserFacts(userId);
  if (!facts) throw new AppError('NOT_FOUND', 'User not found');
  if (source === 'USER' && facts.kycTier < 1)
    throw new AppError(
      'KYC_TIER_REQUIRED',
      'Tier 1 verification is required to withdraw',
      [{ field: 'kycTier', message: 'Tier 1 required' }],
      { requiredTier: 1, currentTier: facts.kycTier }
    );
  const [fee, min, costRule] = await Promise.all([
    getWithdrawalFee(),
    getMinWithdrawal(),
    getPayoutCostRule(),
  ]);
  if (amount.lt(min) || amount.gt(MAX_PAYOUT_NGN))
    throw new AppError(
      'VALIDATION_ERROR',
      `Withdrawals are from ₦${toMoneyString(min)} to ₦${toMoneyString(MAX_PAYOUT_NGN)}`,
      [{ field: 'amount', message: 'Outside the allowed range' }]
    );
  const cost = payoutCost(costRule, amount);
  const bankName =
    bank.bankName ?? (await bankNameFor(bank.bankCode, facts.isReviewSandbox));

  const created = await prisma.$transaction(async (db) => {
    const row = await reserveDebit(
      {
        userId,
        category: 'WITHDRAWAL',
        amount,
        fee,
        cost,
        pricingSnapshot: {
          rule: 'withdrawal-flat',
          feeNgn: fee.toFixed(2),
          costNgn: cost.toFixed(2),
        },
        providerName: 'paystack',
        reference: args.reference,
        idempotencyKey: args.idempotencyKey,
        metadata: {
          source,
          bankName,
          accountName: bank.accountName,
          accountLast4: bank.accountNumber.slice(-4),
        },
      },
      db
    );
    await db.withdrawal.upsert({
      where: { transactionId: row.id },
      update: {},
      create: {
        transactionId: row.id,
        userId,
        bankCode: bank.bankCode,
        bankName,
        accountNumber: bank.accountNumber,
        accountName: bank.accountName,
      },
    });
    return row;
  });
  await notifyWalletChange([{ userId, transactionId: created.id }]);
  if (created.status !== 'PENDING') return created;
  const dispatched = await dispatchPayout(created);
  await announceQueued(dispatched);
  return dispatched;
}

/** A person approves a queued withdrawal. The audit row is written before the money step, which is itself safe to repeat. */
export async function approveWithdrawal(
  transactionId: string,
  actorId: string
): Promise<Transaction> {
  const t = await prisma.transaction.findUnique({
    where: { id: transactionId },
  });
  if (t?.category !== 'WITHDRAWAL')
    throw new AppError('NOT_FOUND', 'Withdrawal not found');
  if (t.status !== 'PENDING_MANUAL_PAYOUT')
    throw new AppError(
      'CONFLICT',
      'This withdrawal is not waiting for approval'
    );
  await prisma.$transaction(async (db) => {
    await db.withdrawal.update({
      where: { transactionId: t.id },
      data: { approvedById: actorId, approvedAt: new Date() },
    });
    await writeAudit(db, {
      actorId,
      action: 'wallet.withdrawal.approve',
      entityType: 'Transaction',
      entityId: t.id,
      reason: 'Approved a manual payout',
      before: { status: t.status },
    });
  });
  return runPayout(t, 'PENDING_MANUAL_PAYOUT');
}

/** A person turns a queued withdrawal down: the hold is released and the user gets the money back. */
export async function rejectWithdrawal(
  transactionId: string,
  actorId: string,
  reason: string
): Promise<Transaction> {
  const t = await prisma.transaction.findUnique({
    where: { id: transactionId },
  });
  if (t?.category !== 'WITHDRAWAL')
    throw new AppError('NOT_FOUND', 'Withdrawal not found');
  if (t.status !== 'PENDING_MANUAL_PAYOUT')
    throw new AppError(
      'CONFLICT',
      'This withdrawal is not waiting for approval'
    );
  // An approval can claim and send this between the check above and the release below.
  const after = await settlePayout(
    t.id,
    { status: 'failed', reason: `Rejected: ${reason}` },
    {
      from: ['PENDING_MANUAL_PAYOUT'],
      onReleased: async (db) => {
        await db.withdrawal.update({
          where: { transactionId: t.id },
          data: { rejectedReason: reason.slice(0, 200) },
        });
        await writeAudit(db, {
          actorId,
          action: 'wallet.withdrawal.reject',
          entityType: 'Transaction',
          entityId: t.id,
          reason,
          before: { status: t.status },
        });
      },
    }
  );
  if (after.status !== 'FAILED')
    throw new AppError('CONFLICT', 'This withdrawal is already being sent');
  return after;
}

/** Asks Paystack about a payout we started. Never decides a failure from a failed lookup (the adapter guarantees it). */
export const resolveWithdrawal: StatusResolver = async (t) => {
  const facts = await getUserFacts(t.userId);
  return getPaymentsProvider({
    sandbox: facts?.isReviewSandbox ?? false,
  }).verifyTransfer(t.reference);
};
registerStatusResolver('WITHDRAWAL', resolveWithdrawal);
