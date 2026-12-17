import type { AppModule } from '../../common/types/app-module';
import { startNotificationWorkers } from './notifications.jobs';
import { notificationsRouter } from './notifications.routes';

export {
  deactivatePushToken,
  registerPushToken,
} from './notifications.service';
export type { PushPlatform } from './notifications.service';
export {
  NOTIFICATION_TYPES,
  type KnownNotificationType,
} from './notifications.catalog';

export const notificationsModule: AppModule = {
  name: 'notifications',
  routes: [{ path: '/notifications', router: notificationsRouter }],
  startWorkers: startNotificationWorkers,
};
