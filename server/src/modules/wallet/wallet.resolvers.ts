import { AppError } from '../../common/errors';
import type { TransactionCategory } from '../../generated/prisma/client';
import type { StatusResolver } from './wallet.types';

const resolvers = new Map<TransactionCategory, StatusResolver>();

/**
 * Lets a service module say how to re-ask its vendor about a pending order. The settlement sweeper
 * calls it for PROCESSING orders that are due and for PENDING ones that never got an answer. Call
 * it when your module is imported (the worker imports every module). The resolver must only report
 * what the vendor says: `failed` only for a definite no, otherwise `pending`.
 */
export function registerStatusResolver(
  category: TransactionCategory,
  resolve: StatusResolver
): void {
  const existing = resolvers.get(category);
  if (existing && existing !== resolve)
    throw new AppError(
      'INTERNAL_ERROR',
      `A status resolver for ${category} is already registered`
    );
  resolvers.set(category, resolve);
}

export const getStatusResolver = (
  category: TransactionCategory
): StatusResolver | undefined => resolvers.get(category);
