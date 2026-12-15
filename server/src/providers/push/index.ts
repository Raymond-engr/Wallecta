import { notBuilt, resolveProvider } from '../factory';
import type { ProviderContext } from '../types';
import { fakePush } from './fake';
import type { PushProvider } from './types';

export { fakePush } from './fake';
export type { PushMessage, PushProvider, PushResult } from './types';

/** The notifications module agent replaces `notBuilt` with the Expo push adapter (EXPO_ACCESS_TOKEN). */
export function getPushProvider(context?: ProviderContext): PushProvider {
  return resolveProvider<PushProvider>(
    'push',
    fakePush,
    () => {
      throw notBuilt('push');
    },
    context
  );
}
