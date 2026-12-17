import type { Prisma } from '../generated/prisma/client';

/**
 * What a paid vendor call answers (ARCHITECTURE section 7). The wallet module acts on exactly these three:
 *
 * - `success`: the vendor confirmed. The hold is captured. `costNgn` is what the vendor really
 *   charged (after its discount, or the gateway fee); the wallet stores it and recomputes the margin.
 * - `failed`: the vendor definitively said no; nothing was or will be delivered. The hold is released.
 * - `pending`: timeout, network error, 5xx, unknown status, anything unclear. The order stays
 *   PROCESSING and is re-queried later. A timeout is not a failure: never refund on `pending`.
 */
export type ProviderOutcome =
  | {
      status: 'success';
      providerRef?: string;
      costNgn?: Prisma.Decimal;
      data?: Record<string, unknown>;
    }
  | { status: 'failed'; reason: string; providerRef?: string }
  | { status: 'pending'; providerRef?: string };

/** Who the call is for. A review sandbox account always gets the fake adapter (DECISIONS D-03). */
export type ProviderContext = { sandbox?: boolean };

/** A wholesale balance, for the low-balance ops alert (PRD section 7). */
export type VendorBalance = { balance: Prisma.Decimal; currency: string };
