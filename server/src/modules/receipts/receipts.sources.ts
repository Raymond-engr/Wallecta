import { AppError } from '../../common/errors';
import type { TransactionCategory } from '../../generated/prisma/client';
import type { ReceiptSource } from './receipts.types';

const sources = new Map<TransactionCategory, ReceiptSource>();

/**
 * Registers who explains a category on a receipt. Call it once at module load. Registering the
 * same function again is a no-op; a different function for the same category is a coding error.
 */
export function registerReceiptSource(
  category: TransactionCategory,
  source: ReceiptSource
): void {
  const existing = sources.get(category);
  if (existing && existing !== source)
    throw new AppError(
      'INTERNAL_ERROR',
      `A receipt source is already registered for ${category}`
    );
  sources.set(category, source);
}

export const getReceiptSource = (
  category: TransactionCategory
): ReceiptSource | undefined => sources.get(category);

/** For tests only. Not exported from the module's index. */
export const clearReceiptSources = (): void => sources.clear();
