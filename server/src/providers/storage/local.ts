import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  randomUUID,
} from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { AppError } from '../../common/errors';
import { assertValidKey } from './keys';
import type { StorageProvider } from './types';

// File layout: "WLK1" | iv (12) | auth tag (16) | ciphertext. The storage key is the AAD, so a
// file copied to another key (another user's folder, say) fails to decrypt instead of being served.
const MAGIC = Buffer.from('WLK1');
const IV_BYTES = 12;
const TAG_BYTES = 16;
const HEADER = MAGIC.length + IV_BYTES + TAG_BYTES;

// Folders a web server or Next.js usually serves. A heuristic: the real rule is in DEPLOYMENT.md section 5.
const SERVED_SEGMENTS = new Set(['public', 'www', 'html', 'static', 'htdocs']);

/** The storage folder must be absolute and must not sit in a folder that looks like a web root. */
export function assertSafeStorageDir(dir: string): void {
  if (!path.isAbsolute(dir)) {
    throw new AppError(
      'INTERNAL_ERROR',
      'KYC_STORAGE_DIR must be an absolute path'
    );
  }
  const segments = path
    .resolve(dir)
    .split(path.sep)
    .map((s) => s.toLowerCase());
  if (segments.some((segment) => SERVED_SEGMENTS.has(segment))) {
    throw new AppError(
      'INTERNAL_ERROR',
      'KYC_STORAGE_DIR must not be inside a served folder (public, www, html, static)'
    );
  }
}

const isMissing = (error: unknown) =>
  typeof error === 'object' &&
  error !== null &&
  (error as { code?: unknown }).code === 'ENOENT';

/**
 * Stores each object as `<dir>/<key>.enc`, encrypted with AES-256-GCM before it is written
 * (DEPLOYMENT.md section 5, rules 1 and 2). `encryptionKey` is 32 bytes and is not the
 * `ENCRYPTION_KEY` used for database fields: losing or leaking one must not expose the other.
 */
export function createLocalStorage(options: {
  dir: string;
  encryptionKey: Buffer;
}): StorageProvider {
  const { encryptionKey } = options;
  if (encryptionKey.length !== 32) {
    throw new AppError(
      'INTERNAL_ERROR',
      'The KYC storage key must be 32 bytes'
    );
  }
  assertSafeStorageDir(options.dir);
  const root = path.resolve(options.dir);

  const fileFor = (key: string): string => {
    assertValidKey(key);
    const file = path.resolve(root, `${key}.enc`);
    // The key check already forbids climbing out; this is the second lock on the same door.
    if (!file.startsWith(root + path.sep)) {
      throw new AppError('INTERNAL_ERROR', 'Invalid storage key');
    }
    return file;
  };

  const encryptBytes = (key: string, plain: Buffer): Buffer => {
    const iv = randomBytes(IV_BYTES);
    const cipher = createCipheriv('aes-256-gcm', encryptionKey, iv);
    cipher.setAAD(Buffer.from(key));
    const body = Buffer.concat([cipher.update(plain), cipher.final()]);
    return Buffer.concat([MAGIC, iv, cipher.getAuthTag(), body]);
  };

  const decryptBytes = (key: string, stored: Buffer): Buffer => {
    if (
      stored.length < HEADER ||
      !stored.subarray(0, MAGIC.length).equals(MAGIC)
    ) {
      throw new AppError('INTERNAL_ERROR', 'Stored file is not readable');
    }
    const iv = stored.subarray(MAGIC.length, MAGIC.length + IV_BYTES);
    const tag = stored.subarray(MAGIC.length + IV_BYTES, HEADER);
    try {
      const decipher = createDecipheriv('aes-256-gcm', encryptionKey, iv);
      decipher.setAAD(Buffer.from(key));
      decipher.setAuthTag(tag);
      return Buffer.concat([
        decipher.update(stored.subarray(HEADER)),
        decipher.final(),
      ]);
    } catch {
      // Wrong key, an edited file or a file moved to another key. No detail.
      throw new AppError('INTERNAL_ERROR', 'Stored file is not readable');
    }
  };

  const readStored = async (key: string): Promise<Buffer> => {
    try {
      return await readFile(fileFor(key));
    } catch (error) {
      if (isMissing(error)) throw new AppError('NOT_FOUND', 'File not found');
      throw error;
    }
  };

  return {
    async save(key, buffer) {
      const file = fileFor(key);
      await mkdir(path.dirname(file), { recursive: true, mode: 0o700 });
      // Write beside the target and rename, so a crash never leaves half a file under the real name.
      const temp = `${file}.${randomUUID()}.tmp`;
      try {
        await writeFile(temp, encryptBytes(key, buffer), { mode: 0o600 });
        await rename(temp, file);
      } catch (error) {
        await rm(temp, { force: true });
        throw error;
      }
    },

    async getAccessUrl(key) {
      await readStored(key);
      return `local://${key}`;
    },

    async delete(key) {
      await rm(fileFor(key), { force: true });
    },

    async read(key) {
      return decryptBytes(key, await readStored(key));
    },
  };
}
