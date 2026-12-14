import { notImplemented } from '../../common/utils/not-implemented';

// CONTRACTS section 9. Typed stubs: the notifications agent replaces every body and keeps every signature.
// To SEND a notification, other modules call enqueueNotification from queues, not this module.

export type PushPlatform = 'IOS' | 'ANDROID' | 'WEB';

export const registerPushToken: (
  userId: string,
  token: string,
  platform: PushPlatform
) => Promise<void> = () => notImplemented('notifications.registerPushToken');

export const deactivatePushToken: (token: string) => Promise<void> = () =>
  notImplemented('notifications.deactivatePushToken');
