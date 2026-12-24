import { toMoneyString } from '../../common/utils/money';
import { logger } from '../../config/logger';
import { prisma, type Tx } from '../../config/prisma';
import { emitToUser } from '../../sockets';
import { inTransaction } from './wallet.ledger';
import { presentTransaction } from './wallet.presenter';

/** Someone's wallet or transaction changed. Collected inside a database transaction, sent after it commits. */
export type WalletEvent = { userId: string; transactionId?: string };

export function balancesPayload(wallet: {
  availableBalance: { toString(): string };
  restrictedBalance: { toString(): string };
  bonusBalance: { toString(): string };
  lockedBalance: { toString(): string };
}) {
  return {
    available: toMoneyString(wallet.availableBalance.toString()),
    restricted: toMoneyString(wallet.restrictedBalance.toString()),
    bonus: toMoneyString(wallet.bonusBalance.toString()),
    locked: toMoneyString(wallet.lockedBalance.toString()),
  };
}

/**
 * Tells the user's open apps to refetch (`wallet:updated`, `transaction:updated`). Never throws: a
 * missed push must not undo money that already moved. Call it only after the database commit; a
 * caller that passed its own `tx` to a wallet function calls this itself when its transaction commits.
 */
export async function notifyWalletChange(events: WalletEvent[]): Promise<void> {
  const users = new Set(events.map((e) => e.userId));
  const transactions = new Set(
    events.flatMap((e) => (e.transactionId ? [e.transactionId] : []))
  );
  try {
    for (const userId of users) {
      const wallet = await prisma.wallet.findUnique({ where: { userId } });
      if (wallet) emitToUser(userId, 'wallet:updated', balancesPayload(wallet));
    }
    for (const id of transactions) {
      const row = await prisma.transaction.findUnique({ where: { id } });
      if (row)
        emitToUser(row.userId, 'transaction:updated', presentTransaction(row));
    }
  } catch (error) {
    logger.warn('Could not send a wallet update', {
      message: error instanceof Error ? error.message : 'unknown',
    });
  }
}

/**
 * Runs `fn` in the caller's transaction or its own, and sends the collected events after our own
 * commit. With a caller transaction nothing is sent: the caller does it when it commits.
 */
export async function withWalletTx<T>(
  tx: Tx | undefined,
  fn: (db: Tx, events: WalletEvent[]) => Promise<T>
): Promise<T> {
  const events: WalletEvent[] = [];
  const result = await inTransaction(tx, (db) => fn(db, events));
  if (!tx) await notifyWalletChange(events);
  return result;
}
