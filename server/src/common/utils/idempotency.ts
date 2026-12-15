import type { Request } from 'express';
import { AppError } from '../errors';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * The client's `Idempotency-Key` header, checked. Money services pass it to
 * `reserveDebit` and `openCredit` so the `Transaction` row carries the same key
 * as the request (ARCHITECTURE section 8, decision D-17). A missing or malformed
 * key throws IDEMPOTENCY_KEY_REQUIRED; on a route behind `idempotent()` it has
 * already been checked once and cannot throw here.
 */
export function getIdempotencyKey(req: Request): string {
  const key = req.header('idempotency-key');
  if (!key) throw new AppError('IDEMPOTENCY_KEY_REQUIRED');
  if (!UUID.test(key)) {
    throw new AppError(
      'IDEMPOTENCY_KEY_REQUIRED',
      'The Idempotency-Key must be a UUID'
    );
  }
  return key;
}
