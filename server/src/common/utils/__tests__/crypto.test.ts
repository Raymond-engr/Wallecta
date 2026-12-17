import { describe, expect, it } from 'vitest';
import { AppError } from '../../errors';
import {
  blindIndex,
  decrypt,
  encrypt,
  keyedHash,
  safeEqual,
  sha256,
} from '../crypto';

describe('encrypt and decrypt', () => {
  it('round-trips and uses a new IV every time', () => {
    const a = encrypt('GIFT-CODE-123');
    expect(a).not.toContain('GIFT-CODE-123');
    expect(a).toMatch(/^v1\./);
    expect(decrypt(a)).toBe('GIFT-CODE-123');
    expect(encrypt('GIFT-CODE-123')).not.toBe(a);
  });

  it('refuses edited ciphertext and the wrong context', () => {
    const payload = encrypt('secret', 'user-1');
    expect(decrypt(payload, 'user-1')).toBe('secret');
    expect(() => decrypt(payload, 'user-2')).toThrow(AppError);
    const parts = payload.split('.');
    parts[3] = Buffer.from('tampered').toString('base64url');
    expect(() => decrypt(parts.join('.'), 'user-1')).toThrow(AppError);
    expect(() => decrypt('not-a-payload')).toThrow(AppError);
  });
});

describe('hashing', () => {
  it('blindIndex is deterministic, case and space insensitive, and not the plain hash', () => {
    expect(blindIndex('12345678901')).toBe(blindIndex(' 12345678901 '));
    expect(blindIndex('abc')).toBe(blindIndex('ABC'));
    expect(blindIndex('12345678901')).not.toBe(sha256('12345678901'));
  });

  it('keyedHash separates domains', () => {
    expect(keyedHash('otp', '1')).not.toBe(keyedHash('other', '1'));
  });

  it('sha256 matches a known value', () => {
    expect(sha256('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
    );
  });
});

describe('safeEqual', () => {
  it('compares equal and unequal strings of any length', () => {
    expect(safeEqual('abc', 'abc')).toBe(true);
    expect(safeEqual('abc', 'abd')).toBe(false);
    expect(safeEqual('abc', 'abcd')).toBe(false);
    expect(safeEqual('', '')).toBe(true);
  });
});
