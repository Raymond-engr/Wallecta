import { AppError } from '../../common/errors';
import { assertValidKey } from './keys';
import type { StorageProvider } from './types';

/**
 * Runs `work` so that a throw becomes a rejected promise. Every StorageProvider method returns a
 * promise, so a caller using `.catch` or `Promise.all` must never see a synchronous throw.
 */
const settle = <T>(work: () => T): Promise<T> =>
  new Promise((resolve) => resolve(work()));

/** For tests and fake mode: nothing touches the disk, and everything is gone when the process ends. */
export function createMemoryStorage(): StorageProvider {
  const files = new Map<string, Buffer>();
  const need = (key: string): Buffer => {
    assertValidKey(key);
    const found = files.get(key);
    if (!found) throw new AppError('NOT_FOUND', 'File not found');
    return found;
  };
  return {
    save: (key, buffer) =>
      settle(() => {
        assertValidKey(key);
        files.set(key, Buffer.from(buffer));
      }),
    getAccessUrl: (key) =>
      settle(() => {
        need(key);
        return `memory://${key}`;
      }),
    delete: (key) =>
      settle(() => {
        assertValidKey(key);
        files.delete(key);
      }),
    read: (key) => settle(() => Buffer.from(need(key))),
  };
}
