import { AppError } from '../../common/errors';
import { alertOps } from '../../common/utils/telegram';
import { logger } from '../../config/logger';
import { prisma } from '../../config/prisma';
import type { Prisma, Transaction } from '../../generated/prisma/client';
import { enqueueNotification } from '../../queues';
import type { VerifiedTransaction } from '../../providers/payments/types';
import { WITHDRAWABLE_CHANNELS, ledgerKey } from './wallet.constants';
import { notifyWalletChange, type WalletEvent } from './wallet.events';
import { getUserFacts } from './wallet.accounts';
import { DEDICATED_CHANNEL, fundingFee } from './wallet.funding.fees';
import { lockWallets, postLegs, ZERO } from './wallet.ledger';
import { assertFundingAllowed } from './wallet.limits';
import { deriveProfit } from './wallet.revenue';
import { getDedicatedFundingFee, getFundingFeeRule } from './wallet.settings';

const naira = (value: Prisma.Decimal) => value.toFixed(2);

export type Credit = { transaction: Transaction; credited: boolean };

export type CreditOptions = {
  /** A person asked (the admin retry): only then may a held deposit be credited. */
  byStaff?: boolean;
};

/**
 * Credits a deposit from what the vendor VERIFIED (never from the webhook body): the status must be
 * success, the currency naira, and for a checkout we started the amount must be exactly what we
 * asked for. The fee and the bucket depend on the channel: card money is spend-only (RESTRICTED);
 * bank transfer, USSD and dedicated-account money is withdrawable (AVAILABLE). The gateway's own
 * fee is recorded as the cost. The daily funding limit is checked under the wallet lock; an
 * over-limit deposit is not credited and is flagged for a person, so the money is never lost.
 */
export async function creditVerifiedDeposit(
  deposit: Transaction,
  verified: VerifiedTransaction,
  opts: CreditOptions = {}
): Promise<Credit> {
  const facts = await getUserFacts(deposit.userId);
  if (!facts) throw new AppError('NOT_FOUND', 'User not found');
  const [rule, dedicatedFee] = await Promise.all([
    getFundingFeeRule(),
    getDedicatedFundingFee(),
  ]);
  const fee = fundingFee({
    amount: verified.amount,
    channel: verified.channel,
    rule,
    dedicatedFee,
  });
  const net = verified.amount.sub(fee);
  const events: WalletEvent[] = [];
  const flagged: string[] = [];

  const result = await prisma.$transaction(
    async (db) => {
      const wallet = (await lockWallets(db, [deposit.userId])).get(
        deposit.userId
      );
      if (!wallet) throw new AppError('NOT_FOUND', 'Wallet not found');
      const t = await db.transaction.findUniqueOrThrow({
        where: { id: deposit.id },
      });
      if (t.status === 'SUCCESS') return { transaction: t, credited: false };
      if (t.status !== 'PENDING' && t.status !== 'PROCESSING') {
        flagged.push(
          `The payment succeeded after this deposit was ${t.status}`
        );
        return {
          transaction: await db.transaction.update({
            where: { id: t.id },
            data: { needsReview: true, reviewReason: flagged[0] ?? '' },
          }),
          credited: false,
        };
      }
      // Held for a person. The owner or a webhook asking again must not decide it: staff may
      // have settled it by hand, and a new day would otherwise clear the limit by itself.
      if (t.needsReview && !opts.byStaff)
        return { transaction: t, credited: false };
      // A dedicated-account payment has no checkout of ours: Paystack made its reference and the amount.
      const dedicated =
        (t.metadata as { channel?: string } | null)?.channel ===
        DEDICATED_CHANNEL;
      // Money that arrives after the account was deleted would be stranded in a wallet nobody can open.
      const problem = facts.deleted
        ? 'The account was deleted before this payment arrived'
        : verified.currency !== 'NGN'
          ? `Paid in ${verified.currency}, not NGN`
          : !dedicated && verified.reference !== t.reference
            ? 'Paystack answered for a different reference'
            : !dedicated && !t.amountNgn.equals(verified.amount)
              ? `Paid ₦${naira(verified.amount)} but ₦${naira(t.amountNgn)} was asked for`
              : net.lte(0)
                ? 'The fee is more than the amount paid'
                : null;
      let reason = problem;
      if (!reason) {
        try {
          await assertFundingAllowed(
            db,
            t.userId,
            facts.kycTier,
            verified.amount
          );
        } catch (error) {
          if (!(error instanceof AppError) || error.code !== 'LIMIT_EXCEEDED')
            throw error;
          reason =
            'Over the daily funding limit. The money was received but not credited';
        }
      }
      if (reason) {
        flagged.push(reason);
        return {
          transaction: await db.transaction.update({
            where: { id: t.id },
            data: { needsReview: true, reviewReason: reason },
          }),
          credited: false,
        };
      }
      const bucket = WITHDRAWABLE_CHANNELS.includes(verified.channel)
        ? 'AVAILABLE'
        : 'RESTRICTED';
      const profit =
        deriveProfit({
          category: 'DEPOSIT',
          direction: 'CREDIT',
          amount: verified.amount,
          fee,
          cost: verified.feeNgn,
        }) ?? ZERO;
      const claimed = await db.transaction.updateMany({
        where: { id: t.id, status: { in: ['PENDING', 'PROCESSING'] } },
        data: {
          status: 'SUCCESS',
          amountNgn: verified.amount,
          feeNgn: fee,
          costNgn: verified.feeNgn,
          profitSpreadNgn: profit,
          providerRef: verified.providerRef,
          settledAt: new Date(),
          nextRequeryAt: null,
          needsReview: false,
          reviewReason: null,
          pricingSnapshot: {
            rule:
              verified.channel === DEDICATED_CHANNEL
                ? 'dedicated-flat'
                : 'rate-capped',
            channel: verified.channel,
            feeNgn: fee.toFixed(2),
            gatewayFeeNgn: verified.feeNgn.toFixed(2),
            rate: rule.rate.toString(),
            capNgn: rule.capNgn.toFixed(2),
          },
          metadata: {
            ...(typeof t.metadata === 'object' && t.metadata !== null
              ? (t.metadata as object)
              : {}),
            channel: verified.channel,
          },
        },
      });
      if (claimed.count !== 1)
        return {
          transaction: await db.transaction.findUniqueOrThrow({
            where: { id: t.id },
          }),
          credited: false,
        };
      await postLegs(db, wallet, t.id, [
        {
          bucket,
          direction: 'CREDIT',
          amount: net,
          category: 'DEPOSIT',
          key: ledgerKey('credit', t.id, bucket, 'CREDIT'),
          description: `Deposit ${t.reference}`,
          metadata: { channel: verified.channel },
        },
      ]);
      events.push({ userId: t.userId, transactionId: t.id });
      return {
        transaction: await db.transaction.findUniqueOrThrow({
          where: { id: t.id },
        }),
        credited: true,
      };
    },
    { maxWait: 5_000, timeout: 20_000 }
  );

  await notifyWalletChange(events);
  if (result.credited) {
    await enqueueNotification({
      userId: deposit.userId,
      type: 'WALLET_FUNDED',
      title: 'Wallet funded',
      body: `₦${naira(net)} was added to your wallet`,
      data: { reference: deposit.reference },
    }).catch((error: unknown) =>
      logger.warn('Could not queue the funding notification', {
        message: error instanceof Error ? error.message : 'unknown',
      })
    );
  }
  for (const reason of flagged)
    await alertOps(
      'A deposit was not credited',
      [`reference: ${deposit.reference}`, `reason: ${reason}`],
      `deposit-flag-${deposit.id}`
    );
  return result;
}
