import { AppError } from '../../common/errors';

const KEY = /^[A-Za-z0-9_-][A-Za-z0-9._-]*(\/[A-Za-z0-9_-][A-Za-z0-9._-]*)*$/;

/**
 * A key is a relative path of safe segments. It never holds `..` (so it cannot climb out of the
 * storage folder), a leading slash, a backslash, an empty segment or a segment that starts with a
 * dot. Keys are made by the backend, so a bad one is a bug, not a user error.
 */
export function assertValidKey(key: string): void {
  if (
    key.length === 0 ||
    key.length > 200 ||
    key.includes('..') ||
    !KEY.test(key)
  ) {
    throw new AppError('INTERNAL_ERROR', 'Invalid storage key');
  }
}
