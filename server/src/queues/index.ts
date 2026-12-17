import { closeQueueHandles, closeTrackedConnections } from './queue';
import { closeWorkers } from './worker';

export { JOBS, QUEUES } from './constants';
export { enqueue, getQueue, scheduleRecurring } from './queue';
export { createWorker, type JobHandler } from './worker';
export {
  enqueueNotification,
  type NotificationChannel,
  type NotificationInput,
} from './notifications';

/** Graceful shutdown: running jobs finish, then queues and their Redis connections close. */
export async function closeQueues(): Promise<void> {
  await closeWorkers();
  await closeQueueHandles();
  await closeTrackedConnections();
}
