import type { AppModule } from '../../common/types/app-module';
import { adminRouter } from './admin.routes';
import { configRouter } from './config.routes';

export const adminModule: AppModule = {
  name: 'admin',
  routes: [{ path: '/config', router: configRouter }],
  adminRoutes: [{ path: '/', router: adminRouter }],
};
