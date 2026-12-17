import { resolveProvider } from '../factory';
import type { ProviderContext } from '../types';
import { createExpoPushProvider } from './expo';
import { fakePush } from './fake';
import type { PushProvider } from './types';

export { createExpoPushProvider, isExpoPushToken } from './expo';
export { fakePush } from './fake';
export type { PushMessage, PushProvider, PushResult } from './types';

/** Expo in live mode. A review sandbox account, and PROVIDERS_MODE=fake, get the fake adapter. */
export function getPushProvider(context?: ProviderContext): PushProvider {
  return resolveProvider<PushProvider>(
    'push',
    fakePush,
    () => createExpoPushProvider(),
    context
  );
}
