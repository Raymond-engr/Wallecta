import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { AppError, ERROR_CODES, zodToDetails } from '..';

describe('ERROR_CODES', () => {
  it.each([
    ['VALIDATION_ERROR', 400],
    ['IDEMPOTENCY_KEY_REQUIRED', 400],
    ['OTP_INVALID', 400],
    ['ACTIVE_BALANCE_EXISTS', 400],
    ['UNAUTHORIZED', 401],
    ['INSUFFICIENT_FUNDS', 402],
    ['FORBIDDEN', 403],
    ['ACCOUNT_SUSPENDED', 403],
    ['EMAIL_NOT_VERIFIED', 403],
    ['PIN_REQUIRED', 403],
    ['INVALID_PIN', 403],
    ['PIN_LOCKED', 403],
    ['OTP_REQUIRED', 403],
    ['KYC_TIER_REQUIRED', 403],
    ['LIMIT_EXCEEDED', 403],
    ['SURFACE_RESTRICTED', 403],
    ['NOT_FOUND', 404],
    ['CONFLICT', 409],
    ['DUPLICATE_IDEMPOTENCY', 409],
    ['IDEMPOTENCY_KEY_REUSED', 409],
    ['PROVIDER_REJECTED', 422],
    ['RATE_LIMITED', 429],
    ['INTERNAL_ERROR', 500],
    ['PROVIDER_UNAVAILABLE', 502],
    ['FEATURE_DISABLED', 503],
  ] as const)('%s answers %i', (code, status) => {
    expect(ERROR_CODES[code].status).toBe(status);
  });

  it('has exactly the 25 codes of CONTRACTS section 5', () => {
    expect(Object.keys(ERROR_CODES)).toHaveLength(25);
  });
});

describe('AppError', () => {
  it('takes the status and default message from the code', () => {
    const error = new AppError('NOT_FOUND');
    expect(error.status).toBe(404);
    expect(error.message).toBe(ERROR_CODES.NOT_FOUND.message);
    expect(error).toBeInstanceOf(Error);
  });

  it('keeps a custom message, details and data', () => {
    const error = new AppError(
      'INVALID_PIN',
      'Wrong',
      [{ field: 'pin', message: 'x' }],
      { remainingAttempts: 2 }
    );
    expect(error.message).toBe('Wrong');
    expect(error.details).toEqual([{ field: 'pin', message: 'x' }]);
    expect(error.data).toEqual({ remainingAttempts: 2 });
  });
});

describe('zodToDetails', () => {
  it('uses dotted field paths and the zod 4 issues list', () => {
    const result = z
      .object({ user: z.object({ email: z.email() }), amount: z.string() })
      .safeParse({ user: { email: 'nope' } });
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(
      zodToDetails(result.error)
        .map((d) => d.field)
        .sort()
    ).toEqual(['amount', 'user.email']);
  });
});
