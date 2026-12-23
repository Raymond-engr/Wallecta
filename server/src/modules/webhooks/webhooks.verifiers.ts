import { createHmac } from 'node:crypto';
import type { IncomingHttpHeaders } from 'node:http';
import { safeEqual, sha256 } from '../../common/utils/crypto';
import { env } from '../../config/env';
import type { WebhookProvider } from '../../generated/prisma/client';

export type WebhookVerifier = {
  /** True only if the signature over the RAW body bytes is right. Use `safeEqual`, never `===`. */
  verify(rawBody: Buffer, headers: IncomingHttpHeaders): boolean;
  /**
   * Names the event. `eventId` must combine the event type and the object id, because vendor
   * ids from different object types collide. Return null if the payload is not recognised.
   */
  describe(payload: unknown): { eventId: string; eventType: string } | null;
};

const rejectEverything: WebhookVerifier = {
  verify: () => false,
  describe: () => null,
};

function textOf(value: unknown): string | undefined {
  return typeof value === 'string' || typeof value === 'number'
    ? String(value)
    : undefined;
}

/**
 * `dedicatedaccount.*` and `customeridentification.*` carry no object id, only the customer.
 * The payload hash keeps separate events apart, and a redelivery of one is still a duplicate.
 */
function customerEventId(
  data: Record<string, unknown> | undefined
): string | undefined {
  const customer = data?.['customer'] as Record<string, unknown> | undefined;
  const code =
    textOf(customer?.['customer_code']) ?? textOf(data?.['customer_code']);
  return code
    ? `${code}:${sha256(JSON.stringify(data)).slice(0, 32)}`
    : undefined;
}

/** Paystack: HMAC-SHA512 of the raw body with the secret key, in `x-paystack-signature`. */
export const paystackVerifier: WebhookVerifier = {
  verify(rawBody, headers) {
    const secret = env.PAYSTACK_SECRET_KEY;
    const signature = headers['x-paystack-signature'];
    if (!secret || typeof signature !== 'string') return false;
    return safeEqual(
      createHmac('sha512', secret).update(rawBody).digest('hex'),
      signature.trim().toLowerCase()
    );
  },
  describe(payload) {
    if (typeof payload !== 'object' || payload === null) return null;
    const { event, data } = payload as {
      event?: unknown;
      data?: Record<string, unknown>;
    };
    if (typeof event !== 'string' || event === '') return null;
    const objectId =
      textOf(data?.id) ??
      textOf(data?.reference) ??
      textOf(data?.transfer_code) ??
      customerEventId(data);
    return objectId
      ? { eventId: `${event}:${objectId}`, eventType: event }
      : null;
  },
};

// Until a vendor's module registers its verified scheme, its webhooks are refused (fail closed).
const verifiers = new Map<WebhookProvider, WebhookVerifier>([
  ['PAYSTACK', paystackVerifier],
]);

/**
 * A module agent calls this once, at import time, with the vendor's documented signature
 * scheme. Example: `registerWebhookVerifier('MAPLERAD', maplerad.verifier)`.
 */
export function registerWebhookVerifier(
  provider: WebhookProvider,
  verifier: WebhookVerifier
): void {
  verifiers.set(provider, verifier);
}

export function getWebhookVerifier(provider: WebhookProvider): WebhookVerifier {
  return verifiers.get(provider) ?? rejectEverything;
}
