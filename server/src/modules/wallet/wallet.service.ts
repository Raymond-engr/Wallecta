import type {
  Prisma,
  Transaction,
  TransactionCategory,
} from '../../generated/prisma/client';
import type { Tx } from '../../config/prisma';
import { AppError } from '../../common/errors';
import { notImplemented } from '../../common/utils/not-implemented';
import type { ProviderOutcome } from '../../providers/types';
import type {
  Balances,
  NewTransaction,
  TransactionFilters,
} from './wallet.types';

// CONTRACTS section 8. Typed stubs: the wallet agent replaces every body and keeps every signature.

export const createWallet: (userId: string, tx: Tx) => Promise<void> = () =>
  notImplemented('wallet.createWallet');

export const getBalances: (userId: string) => Promise<Balances> = () =>
  notImplemented('wallet.getBalances');

export const reserveDebit: (
  input: NewTransaction & { useBonus?: boolean },
  tx?: Tx
) => Promise<Transaction> = () => notImplemented('wallet.reserveDebit');

export const openCredit: (
  input: NewTransaction,
  tx?: Tx
) => Promise<Transaction> = () => notImplemented('wallet.openCredit');

export const settleTransaction: (
  transactionId: string,
  outcome: ProviderOutcome
) => Promise<Transaction> = () => notImplemented('wallet.settleTransaction');

export const creditNow: (
  input: NewTransaction & { bucket: 'AVAILABLE' | 'RESTRICTED' | 'BONUS' },
  tx?: Tx
) => Promise<Transaction> = () => notImplemented('wallet.creditNow');

export const debitNow: (
  input: NewTransaction,
  tx?: Tx
) => Promise<Transaction> = () => notImplemented('wallet.debitNow');

export const refundTransaction: (
  transactionId: string,
  args: { reason: string; actorId?: string }
) => Promise<Transaction> = () => notImplemented('wallet.refundTransaction');

export const transferP2P: (args: {
  fromUserId: string;
  toUserId: string;
  amount: Prisma.Decimal;
  note?: string;
}) => Promise<{ debit: Transaction; credit: Transaction }> = () =>
  notImplemented('wallet.transferP2P');

export const getTransaction: (
  userId: string,
  transactionId: string
) => Promise<Transaction> = () => notImplemented('wallet.getTransaction');

export const listTransactions: (
  userId: string,
  filters: TransactionFilters
) => Promise<{ items: Transaction[]; total: number }> = () =>
  notImplemented('wallet.listTransactions');

/** Lets a service module say how to re-ask its vendor about a pending order. Called by the settlement sweeper. */
export const registerStatusResolver: (
  category: TransactionCategory,
  resolve: (transaction: Transaction) => Promise<ProviderOutcome>
) => void = () => {
  throw new AppError(
    'INTERNAL_ERROR',
    'Not implemented: wallet.registerStatusResolver'
  );
};
