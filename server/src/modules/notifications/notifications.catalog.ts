import type { NotificationChannel } from '../../queues';

/**
 * Notification types that have their own wording or email template. Other modules may send any
 * other `type` string: it gets the default channels and the generic email. Using these constants
 * keeps the strings from drifting between the sender and the template.
 */
export const NOTIFICATION_TYPES = {
  PIN_LOCKED: 'PIN_LOCKED',
  WITHDRAWAL_QUEUED: 'WITHDRAWAL_QUEUED',
  WITHDRAWAL_COMPLETED: 'WITHDRAWAL_COMPLETED',
  SUPPORT_TICKET_UPDATED: 'SUPPORT_TICKET_UPDATED',
} as const;

export type KnownNotificationType =
  (typeof NOTIFICATION_TYPES)[keyof typeof NOTIFICATION_TYPES];

const EVERYWHERE: NotificationChannel[] = ['in_app', 'push', 'email'];
// An unknown type reaches the app (list, live event and push) but is not emailed unless the sender asks.
const APP_ONLY: NotificationChannel[] = ['in_app', 'push'];

const DEFAULT_CHANNELS: Record<KnownNotificationType, NotificationChannel[]> = {
  PIN_LOCKED: EVERYWHERE,
  WITHDRAWAL_QUEUED: EVERYWHERE,
  WITHDRAWAL_COMPLETED: EVERYWHERE,
  SUPPORT_TICKET_UPDATED: EVERYWHERE,
};

const isKnown = (type: string): type is KnownNotificationType =>
  Object.hasOwn(DEFAULT_CHANNELS, type);

/** The sender's own `channels` win. Without them, the type decides. */
export function resolveChannels(
  type: string,
  requested?: NotificationChannel[]
): NotificationChannel[] {
  if (requested && requested.length > 0) return [...new Set(requested)];
  return isKnown(type) ? DEFAULT_CHANNELS[type] : APP_ONLY;
}
