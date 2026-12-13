import { describe, expect, it } from 'vitest';
import { REDACTED, isSensitiveKey, redact } from '../log-redaction';

describe('isSensitiveKey', () => {
  it.each([
    'password',
    'passwordHash',
    'newPassword',
    'pin',
    'transactionPin',
    'x-transaction-pin',
    'otp',
    'otpCode',
    'accessToken',
    'refresh_token',
    'token',
    'authorization',
    'Authorization',
    'cookie',
    'set-cookie',
    'nin',
    'BVN',
    'pan',
    'cvv',
    'cardCode',
    'giftCardCode',
    'idNumber',
    'idNumberEncrypted',
    'passportNumber',
    'JWT_ACCESS_SECRET',
    'clientSecret',
    'PAYSTACK_SECRET_KEY',
    'x-api-key',
    'apiKey',
    'ENCRYPTION_KEY',
    'BLIND_INDEX_KEY',
  ])('redacts %s', (key) => expect(isSensitiveKey(key)).toBe(true));

  it.each([
    'pinFailedAttempts',
    'shipping',
    'mapping',
    'code',
    'status',
    'userId',
    'amount',
    'reference',
    'email',
    'requestId',
    'panel',
    'ninja',
  ])('keeps %s', (key) => expect(isSensitiveKey(key)).toBe(false));
});

describe('redact', () => {
  it('redacts at any depth, in arrays and in nested objects', () => {
    const input = {
      userId: 'u1',
      body: { amount: '10.00', credentials: { password: 'p', pin: '123456' } },
      headers: {
        authorization: 'Bearer abc',
        'x-request-id': 'r1',
        Cookie: 'sid=1',
      },
      list: [{ otp: '111111', ok: true }],
    };
    expect(redact(input)).toEqual({
      userId: 'u1',
      body: {
        amount: '10.00',
        credentials: { password: REDACTED, pin: REDACTED },
      },
      headers: {
        authorization: REDACTED,
        'x-request-id': 'r1',
        Cookie: REDACTED,
      },
      list: [{ otp: REDACTED, ok: true }],
    });
  });

  it('does not change the object it was given', () => {
    const input = { nested: { password: 'p' } };
    redact(input);
    expect(input.nested.password).toBe('p');
  });

  it('survives cycles and repeated references', () => {
    const shared = { a: 1 };
    const input: Record<string, unknown> = { one: shared, two: shared };
    input['self'] = input;
    expect(redact(input)).toEqual({
      one: { a: 1 },
      two: { a: 1 },
      self: '[Circular]',
    });
  });

  it('redacts inside errors, such as an HTTP client error carrying request headers', () => {
    const error = Object.assign(new Error('boom'), {
      config: { headers: { Authorization: 'Bearer abc' } },
    });
    const out = redact(error) as unknown as {
      message: string;
      config: { headers: Record<string, string> };
    };
    expect(out.message).toBe('boom');
    expect(out.config.headers['Authorization']).toBe(REDACTED);
  });

  it('serialises dates and decimals through toJSON, and leaves primitives alone', () => {
    const date = new Date('2026-12-10T00:00:00.000Z');
    expect(redact({ at: date, n: 5, s: 'x', nil: null, big: 10n })).toEqual({
      at: '2026-12-10T00:00:00.000Z',
      n: 5,
      s: 'x',
      nil: null,
      big: '10',
    });
  });

  it('stops at a maximum depth', () => {
    let deep: Record<string, unknown> = { password: 'p' };
    for (let i = 0; i < 20; i += 1) deep = { next: deep };
    expect(JSON.stringify(redact(deep))).toContain('[MaxDepth]');
  });
});
