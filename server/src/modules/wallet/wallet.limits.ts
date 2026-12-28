import { AppError } from '../../common/errors';
import { toMoneyString } from '../../common/utils/money';
import type { Tx } from '../../config/prisma';
import { Prisma } from '../../generated/prisma/client';
import {
  OPEN_STATUSES,
  OUTFLOW_CATEGORIES,
  startOfLagosDay,
} from './wallet.constants';
import { ZERO } from './wallet.ledger';
import { getDailyLimit } from './wallet.settings';

type Kind = 'outflow' | 'funding';

function exceeded(
  kind: Kind,
  limit: Prisma.Decimal,
  used: Prisma.Decimal
): AppError {
  const remaining = Prisma.Decimal.max(limit.sub(used), ZERO);
  return new AppError(
    'LIMIT_EXCEEDED',
    kind === 'funding'
      ? 'This would take you over your daily funding limit'
      : 'This would take you over your daily limit',
    undefined,
    {
      limitNgn: toMoneyString(limit),
      usedTodayNgn: toMoneyString(used),
      remainingNgn: toMoneyString(remaining),
    }
  );
}

/** Money that left or is leaving this wallet since midnight in Lagos (held money counts, failed does not). */
export async function outflowToday(
  db: Tx,
  userId: string,
  now: Date = new Date()
): Promise<Prisma.Decimal> {
  const sum = await db.transaction.aggregate({
    _sum: { amountNgn: true, feeNgn: true },
    where: {
      userId,
      direction: 'DEBIT',
      category: { in: [...OUTFLOW_CATEGORIES] },
      status: { in: [...OPEN_STATUSES, 'SUCCESS'] },
      createdAt: { gte: startOfLagosDay(now) },
    },
  });
  return (sum._sum.amountNgn ?? ZERO).add(sum._sum.feeNgn ?? ZERO);
}

/** Money that reached this wallet from outside (deposits) since midnight in Lagos. */
export async function fundedToday(
  db: Tx,
  userId: string,
  now: Date = new Date()
): Promise<Prisma.Decimal> {
  const sum = await db.transaction.aggregate({
    _sum: { amountNgn: true },
    where: {
      userId,
      direction: 'CREDIT',
      category: 'DEPOSIT',
      status: 'SUCCESS',
      settledAt: { gte: startOfLagosDay(now) },
    },
  });
  return sum._sum.amountNgn ?? ZERO;
}

/** Call with the wallet locked, so two requests cannot both pass on the same remaining room. */
export async function assertOutflowAllowed(
  db: Tx,
  userId: string,
  tier: number,
  adding: Prisma.Decimal
): Promise<void> {
  const [limit, used] = await Promise.all([
    getDailyLimit(tier),
    outflowToday(db, userId),
  ]);
  if (used.add(adding).gt(limit)) throw exceeded('outflow', limit, used);
}

export async function assertFundingAllowed(
  db: Tx,
  userId: string,
  tier: number,
  adding: Prisma.Decimal
): Promise<void> {
  const [limit, used] = await Promise.all([
    getDailyLimit(tier),
    fundedToday(db, userId),
  ]);
  if (used.add(adding).gt(limit)) throw exceeded('funding', limit, used);
}
