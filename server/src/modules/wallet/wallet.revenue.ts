import type {
  Prisma,
  TransactionCategory,
} from '../../generated/prisma/client';
import { PURCHASE_CATEGORIES } from './wallet.constants';

/**
 * The margin a settled transaction made, when the wallet can work it out (D-25, D-26):
 * a purchase earns amount + fee - cost; a withdrawal or a deposit earns its fee minus what the
 * gateway charged. Anything else (a gift card sale, a crypto trade) gets its margin from the
 * module that priced it, so this returns null and the stored value stays.
 */
export function deriveProfit(args: {
  category: TransactionCategory;
  direction: 'CREDIT' | 'DEBIT';
  amount: Prisma.Decimal;
  fee: Prisma.Decimal;
  cost: Prisma.Decimal;
}): Prisma.Decimal | null {
  const { category, direction, amount, fee, cost } = args;
  if (direction === 'DEBIT' && PURCHASE_CATEGORIES.includes(category))
    return amount.add(fee).sub(cost);
  if (direction === 'DEBIT' && category === 'WITHDRAWAL') return fee.sub(cost);
  if (direction === 'CREDIT' && category === 'DEPOSIT') return fee.sub(cost);
  return null;
}
