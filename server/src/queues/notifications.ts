import type { JobsOptions } from 'bullmq';
import { JOBS, QUEUES } from './constants';
import { enqueue } from './queue';

export type NotificationChannel = 'in_app' | 'push' | 'email';

export type NotificationInput = {
  userId: string;
  type: string;
  title: string;
  body: string;
  /** Small public values such as a reference. Never a code, token or PIN. */
  data?: Record<string, string | number | boolean | null>;
  /** Defaults to the notifications module's own choice per type. */
  channels?: NotificationChannel[];
};

/** How every module sends a notification. The `notifications` module processes it. */
export function enqueueNotification(
  input: NotificationInput,
  opts?: JobsOptions
) {
  return enqueue(QUEUES.notifications, JOBS.notifications.send, input, opts);
}
