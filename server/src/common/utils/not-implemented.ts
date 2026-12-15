import { AppError } from '../errors';

/** What a stub returns until the owning module is built. Callers see INTERNAL_ERROR, never a silent default. */
export function notImplemented(name: string): Promise<never> {
  return Promise.reject(
    new AppError('INTERNAL_ERROR', `Not implemented: ${name}`)
  );
}
