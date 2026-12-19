import { toMoneyString } from '../../common/utils/money';
import { alertOps } from '../../common/utils/telegram';
import { logger } from '../../config/logger';
import type { Transaction } from '../../generated/prisma/client';
import { enqueueNotification } from '../../queues';
import { NOTIFICATION_TYPES } from '../notifications';

/** What the withdrawal emails show: the reference and the amount, both as text. */
const moneyData = (t: Transaction) => ({
  reference: t.reference,
  amount: toMoneyString(t.amountNgn),
});

/** A failed notification must never undo a payout, so it is logged and dropped. */
const quietly = (job: Promise<unknown>) =>
  job.catch((error: unknown) =>
    logger.warn('Could not queue a payout notification', {
      message: error instanceof Error ? error.message : 'unknown',
    })
  );

/** A withdrawal that is accepted but not finished: queued for a person, or sent and waiting for the bank. */
export async function announceQueued(t: Transaction): Promise<void> {
  if (
    t.status === 'SUCCESS' ||
    t.status === 'FAILED' ||
    t.status === 'REFUNDED'
  )
    return;
  await quietly(
    enqueueNotification(
      {
        userId: t.userId,
        type: NOTIFICATION_TYPES.WITHDRAWAL_QUEUED,
        title: 'Withdrawal received',
        body: `Your withdrawal of ₦${toMoneyString(t.amountNgn)} is being processed`,
        data: moneyData(t),
      },
      { jobId: `withdrawal-queued-${t.id}` }
    )
  );
}

/** A payout reached SUCCESS or FAILED: tell the user, and tell ops when money had to be released. */
export async function announceEnded(t: Transaction): Promise<void> {
  if (t.status === 'SUCCESS')
    await quietly(
      enqueueNotification(
        {
          userId: t.userId,
          type: NOTIFICATION_TYPES.WITHDRAWAL_COMPLETED,
          title: 'Withdrawal sent',
          body: `₦${toMoneyString(t.amountNgn)} was sent to your bank account`,
          data: moneyData(t),
        },
        { jobId: `withdrawal-completed-${t.id}` }
      )
    );
  if (t.status === 'FAILED') {
    await quietly(
      enqueueNotification({
        userId: t.userId,
        type: 'WITHDRAWAL_FAILED',
        title: 'Withdrawal failed',
        body: `Your withdrawal of ₦${toMoneyString(t.amountNgn)} did not go through. The money is back in your wallet`,
        data: moneyData(t),
      })
    );
    await alertOps(
      'A bank payout failed and was released',
      [`reference: ${t.reference}`, `reason: ${t.failureReason ?? 'unknown'}`],
      `payout-failed-${t.id}`
    );
  }
}
