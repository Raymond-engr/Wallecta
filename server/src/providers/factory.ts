import { AppError } from '../common/errors';
import { env } from '../config/env';
import type { ProviderContext } from './types';

const liveInstances = new Map<string, unknown>();

export function notBuilt(capability: string): AppError {
  return new AppError(
    'INTERNAL_ERROR',
    `The live ${capability} adapter has not been built yet`
  );
}

/**
 * Picks the adapter. The fake one is used when PROVIDERS_MODE is `fake`, and always for
 * a review sandbox account, so a reviewer login never reaches a real vendor or real money.
 * The live adapter is built once, on first use.
 */
export function resolveProvider<T>(
  capability: string,
  fake: T,
  buildLive: () => T,
  context: ProviderContext = {}
): T {
  if (context.sandbox || env.PROVIDERS_MODE === 'fake') return fake;
  if (!liveInstances.has(capability))
    liveInstances.set(capability, buildLive());
  return liveInstances.get(capability) as T;
}
