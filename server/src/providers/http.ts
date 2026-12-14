import axios, { type AxiosInstance } from 'axios';
import { logger } from '../config/logger';
import type { ProviderOutcome } from './types';

export type VendorClientConfig = {
  /** Used in logs only. */
  name: string;
  baseURL: string;
  /** Auth and static headers. Never logged. */
  headers?: Record<string, string>;
  timeoutMs?: number;
};

// A vendor answering one of these has looked at the request and said no.
// 408, 409, 425 and 429 are left out on purpose: they do not prove nothing happened.
const REJECTION_STATUSES = new Set([400, 401, 402, 403, 404, 405, 410, 422]);

/**
 * An axios client with a timeout and a safe log line per call (vendor, method, path,
 * status; no headers, no bodies). It does NOT retry: a non-idempotent POST must be
 * re-queried, not repeated. Adapters pass their own `reference` as the vendor's
 * request or idempotency id.
 */
export function createVendorClient(config: VendorClientConfig): AxiosInstance {
  const client = axios.create({
    baseURL: config.baseURL,
    headers: config.headers,
    timeout: config.timeoutMs ?? 15_000,
    maxRedirects: 0,
  });
  client.interceptors.response.use(
    (response) => {
      logger.info('Vendor call', {
        vendor: config.name,
        method: response.config.method,
        path: response.config.url,
        status: response.status,
      });
      return response;
    },
    (error: unknown) => {
      if (axios.isAxiosError(error)) {
        logger.warn('Vendor call failed', {
          vendor: config.name,
          method: error.config?.method,
          path: error.config?.url,
          status: error.response?.status,
          code: error.code,
        });
      }
      return Promise.reject(
        error instanceof Error ? error : new Error('Vendor call failed')
      );
    }
  );
  return client;
}

function reasonFrom(data: unknown): string | undefined {
  let candidate: unknown;
  if (typeof data === 'string') candidate = data;
  else if (typeof data === 'object' && data !== null) {
    candidate = ['message', 'error', 'error_description', 'detail']
      .map((key) => (data as Record<string, unknown>)[key])
      .find((v) => typeof v === 'string');
  }
  if (typeof candidate !== 'string') return undefined;
  // Control characters out, length capped: the text is stored and shown to staff.
  const clean = [...candidate]
    .map((ch) => (ch.charCodeAt(0) < 32 ? ' ' : ch))
    .join('')
    .trim()
    .slice(0, 200);
  return clean || undefined;
}

/**
 * Turns a thrown vendor error into an outcome. Only an explicit rejection (a 4xx that
 * means "no") is `failed`. A timeout, a dropped connection, a 5xx, a 408/409/429 and anything
 * unrecognised are `pending`, because the vendor may have done the work.
 */
export function toOutcomeFromError(
  error: unknown
): Exclude<ProviderOutcome, { status: 'success' }> {
  if (
    axios.isAxiosError(error) &&
    error.response &&
    REJECTION_STATUSES.has(error.response.status)
  ) {
    return {
      status: 'failed',
      reason:
        reasonFrom(error.response.data) ??
        `The vendor answered ${error.response.status}`,
    };
  }
  return { status: 'pending' };
}
