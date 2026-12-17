import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from 'node:crypto';
import { env } from '../../config/env';
import { AppError } from '../errors';

const VERSION = 'v1';
let encryptionKey: Buffer | undefined;
let blindKey: Buffer | undefined;

function loadKey(base64: string, name: string): Buffer {
  const key = Buffer.from(base64, 'base64');
  if (key.length !== 32)
    throw new AppError(
      'INTERNAL_ERROR',
      `${name} must be 32 bytes, base64 encoded`
    );
  return key;
}

function getEncryptionKey(): Buffer {
  return (encryptionKey ??= loadKey(env.ENCRYPTION_KEY, 'ENCRYPTION_KEY'));
}

function getBlindKey(): Buffer {
  return (blindKey ??= loadKey(env.BLIND_INDEX_KEY, 'BLIND_INDEX_KEY'));
}

/**
 * AES-256-GCM. Output is `v1.<iv>.<tag>.<ciphertext>` (base64url). `aad` binds
 * the ciphertext to a context such as the owning row, so it cannot be moved.
 */
export function encrypt(text: string, aad?: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
  if (aad) cipher.setAAD(Buffer.from(aad));
  const body = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  return [VERSION, iv, cipher.getAuthTag(), body]
    .map((p) => (typeof p === 'string' ? p : p.toString('base64url')))
    .join('.');
}

export function decrypt(payload: string, aad?: string): string {
  const [version, iv, tag, body] = payload.split('.');
  if (version !== VERSION || !iv || !tag || body === undefined) {
    throw new AppError('INTERNAL_ERROR', 'Unreadable encrypted value');
  }
  try {
    const decipher = createDecipheriv(
      'aes-256-gcm',
      getEncryptionKey(),
      Buffer.from(iv, 'base64url')
    );
    decipher.setAuthTag(Buffer.from(tag, 'base64url'));
    if (aad) decipher.setAAD(Buffer.from(aad));
    return Buffer.concat([
      decipher.update(Buffer.from(body, 'base64url')),
      decipher.final(),
    ]).toString('utf8');
  } catch {
    // Wrong key, edited ciphertext or wrong context: never say which.
    throw new AppError('INTERNAL_ERROR', 'Unreadable encrypted value');
  }
}

export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

/** HMAC-SHA256 with the blind-index key, separated by a domain so hashes never cross uses. */
export function keyedHash(domain: string, value: string): string {
  return createHmac('sha256', getBlindKey())
    .update(`${domain}\0${value}`)
    .digest('hex');
}

/** Deterministic and keyed: finds a duplicate NIN or code without storing it readable. */
export function blindIndex(value: string): string {
  return keyedHash('blind-index', value.trim().toLowerCase());
}

/** Constant time for any two strings, whatever their lengths. */
export function safeEqual(a: string, b: string): boolean {
  return timingSafeEqual(
    createHash('sha256').update(a).digest(),
    createHash('sha256').update(b).digest()
  );
}
