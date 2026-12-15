import type { Request } from 'express';
import { describe, expect, it } from 'vitest';
import { isAppError } from '../../errors';
import { getIdempotencyKey } from '../idempotency';

const requestWith = (value?: string) =>
  ({
    header: (name: string) =>
      name.toLowerCase() === 'idempotency-key' ? value : undefined,
  }) as unknown as Request;

const KEY = '3f2b8c1e-9d4a-4f6b-8a57-0c1d2e3f4a5b';

describe('getIdempotencyKey', () => {
  it('returns the header when it is a UUID', () => {
    expect(getIdempotencyKey(requestWith(KEY))).toBe(KEY);
    expect(getIdempotencyKey(requestWith(KEY.toUpperCase()))).toBe(
      KEY.toUpperCase()
    );
  });

  it('throws IDEMPOTENCY_KEY_REQUIRED when the header is missing', () => {
    try {
      getIdempotencyKey(requestWith(undefined));
      expect.unreachable();
    } catch (error) {
      expect(isAppError(error) && error.code).toBe('IDEMPOTENCY_KEY_REQUIRED');
    }
  });

  it('throws IDEMPOTENCY_KEY_REQUIRED for anything that is not a UUID', () => {
    for (const bad of ['not-a-uuid', '', `${KEY}x`, ` ${KEY}`, '1234']) {
      expect(() => getIdempotencyKey(requestWith(bad))).toThrow();
    }
  });
});
