import { alertOps } from '../../common/utils/telegram';
import { logger } from '../../config/logger';
import { prisma } from '../../config/prisma';
import { Prisma } from '../../generated/prisma/client';
import { DAY_MS, PURCHASE_CATEGORIES } from './wallet.constants';

type Mismatch = {
  walletId: string;
  bucket: string;
  cached: string;
  ledger: string;
};

/**
 * The cached balances are a cache of the ledger: per wallet and bucket, credits minus debits must
 * equal the stored balance, and LOCKED must equal the sum of the holds still held. Any difference
 * means money moved without the ledger knowing, so ops are told at once.
 */
export async function ledgerCheck(): Promise<Mismatch[]> {
  const rows = await prisma.$queryRaw<
    {
      wallet_id: string;
      bucket: string;
      balance: Prisma.Decimal;
      net: Prisma.Decimal;
    }[]
  >`
    WITH sums AS (
      SELECT wallet_id, bucket::text AS bucket,
             SUM(CASE WHEN direction = 'CREDIT' THEN amount ELSE -amount END) AS net
      FROM ledger_entries GROUP BY wallet_id, bucket
    ), cached AS (
      SELECT id AS wallet_id, 'AVAILABLE' AS bucket, available_balance AS balance FROM wallets
      UNION ALL SELECT id, 'RESTRICTED', restricted_balance FROM wallets
      UNION ALL SELECT id, 'BONUS', bonus_balance FROM wallets
      UNION ALL SELECT id, 'LOCKED', locked_balance FROM wallets
    )
    SELECT c.wallet_id, c.bucket, c.balance, COALESCE(s.net, 0) AS net
    FROM cached c
    LEFT JOIN sums s ON s.wallet_id = c.wallet_id AND s.bucket = c.bucket
    WHERE c.balance <> COALESCE(s.net, 0)
    LIMIT 200`;
  const held = await prisma.$queryRaw<
    { wallet_id: string; locked: Prisma.Decimal; held: Prisma.Decimal }[]
  >`
    SELECT w.id AS wallet_id, w.locked_balance AS locked,
           COALESCE(SUM(h.amount) FILTER (WHERE h.status = 'HELD'), 0) AS held
    FROM wallets w LEFT JOIN wallet_holds h ON h.wallet_id = w.id
    GROUP BY w.id
    HAVING w.locked_balance <> COALESCE(SUM(h.amount) FILTER (WHERE h.status = 'HELD'), 0)
    LIMIT 200`;
  const mismatches: Mismatch[] = [
    ...rows.map((r) => ({
      walletId: r.wallet_id,
      bucket: r.bucket,
      cached: r.balance.toString(),
      ledger: r.net.toString(),
    })),
    ...held.map((r) => ({
      walletId: r.wallet_id,
      bucket: 'LOCKED (holds)',
      cached: r.locked.toString(),
      ledger: r.held.toString(),
    })),
  ];
  if (mismatches.length > 0) {
    logger.error('Ledger check found differences', {
      count: mismatches.length,
    });
    await alertOps(
      'The ledger does not match the cached balances',
      [
        `${mismatches.length} wallet bucket(s) differ`,
        ...mismatches
          .slice(0, 5)
          .map(
            (m) =>
              `wallet ${m.walletId} ${m.bucket}: cached ${m.cached}, ledger ${m.ledger}`
          ),
      ],
      'ledger-check'
    );
  }
  return mismatches;
}

/**
 * Every settled purchase satisfies profitSpread = amount + fee - cost (D-25, D-26). Looks at the
 * last 3 days so a missed run is covered; older rows were reported when they settled.
 */
export async function revenueCheck(
  now: Date = new Date()
): Promise<{ reference: string }[]> {
  const since = new Date(now.getTime() - 3 * DAY_MS);
  const bad = await prisma.$queryRaw<{ reference: string }[]>`
    SELECT reference FROM transactions
    WHERE status = 'SUCCESS' AND direction = 'DEBIT'
      AND category::text IN (${Prisma.join([...PURCHASE_CATEGORIES])})
      AND settled_at >= ${since}
      AND profit_spread_ngn <> amount_ngn + fee_ngn - cost_ngn
    ORDER BY settled_at DESC LIMIT 200`;
  if (bad.length > 0) {
    logger.error('Revenue check found purchases that do not add up', {
      count: bad.length,
    });
    await alertOps(
      'Settled purchases where profit does not equal amount + fee - cost',
      [
        `${bad.length} transaction(s)`,
        ...bad.slice(0, 5).map((b) => b.reference),
      ],
      'revenue-check'
    );
  }
  return bad;
}
