import { toMoneyString } from '../../common/utils/money';
import type { Transaction } from '../../generated/prisma/client';

const PUBLIC_METADATA_KEYS = [
  'note',
  'bankName',
  'accountName',
  'accountLast4',
  'channel',
  'source',
];

function publicMetadata(metadata: unknown): Record<string, unknown> | null {
  if (typeof metadata !== 'object' || metadata === null) return null;
  const record = metadata as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const key of PUBLIC_METADATA_KEYS)
    if (record[key] !== undefined) out[key] = record[key];
  return Object.keys(out).length > 0 ? out : null;
}

export type Counterparty = { username: string; name: string };

/**
 * A transaction for the app. The user never sees what Wallecta paid a vendor, its margin, the
 * vendor's own words for a failure, or internal review flags: `admin: true` adds them.
 * `chargedNgn` is what the user paid (amount plus fee on a debit); `creditedNgn` is what a
 * credit put in the wallet (amount minus fee).
 */
export function presentTransaction(
  t: Transaction,
  opts: { admin?: boolean; counterparty?: Counterparty | null } = {}
) {
  const isDebit = t.direction === 'DEBIT';
  const charged = isDebit ? t.amountNgn.add(t.feeNgn) : t.amountNgn;
  const base = {
    id: t.id,
    reference: t.reference,
    direction: t.direction,
    category: t.category,
    status: t.status,
    currency: 'NGN',
    amountNgn: toMoneyString(t.amountNgn),
    feeNgn: toMoneyString(t.feeNgn),
    chargedNgn: toMoneyString(charged),
    creditedNgn: isDebit ? null : toMoneyString(t.amountNgn.sub(t.feeNgn)),
    counterparty: opts.counterparty ?? null,
    receiptUrl: t.receiptUrl,
    failureReason:
      t.status === 'FAILED'
        ? isDebit
          ? 'The transaction could not be completed. Your money was returned'
          : 'The payment was not completed'
        : null,
    metadata: publicMetadata(t.metadata),
    createdAt: t.createdAt.toISOString(),
    settledAt: t.settledAt?.toISOString() ?? null,
  };
  if (!opts.admin) return base;
  return {
    ...base,
    userId: t.userId,
    counterpartyUserId: t.counterpartyUserId,
    failureReason: t.failureReason,
    costNgn: toMoneyString(t.costNgn),
    profitSpreadNgn: toMoneyString(t.profitSpreadNgn),
    pricingSnapshot: t.pricingSnapshot,
    providerName: t.providerName,
    providerRef: t.providerRef,
    needsReview: t.needsReview,
    reviewReason: t.reviewReason,
    requeryCount: t.requeryCount,
    nextRequeryAt: t.nextRequeryAt?.toISOString() ?? null,
    idempotencyKey: t.idempotencyKey,
    metadata: t.metadata,
  };
}
