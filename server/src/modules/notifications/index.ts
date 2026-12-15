import type { AppModule } from '../../common/types/app-module';
import { notificationsRouter } from './notifications.routes';

export {
  deactivatePushToken,
  registerPushToken,
} from './notifications.service';
export type { PushPlatform } from './notifications.service';

export const notificationsModule: AppModule = {
  name: 'notifications',
  routes: [{ path: '/notifications', router: notificationsRouter }],
};
