import type { AppModule } from '../../common/types/app-module';
import { adminRouter } from './admin.routes';

export const adminModule: AppModule = {
  name: 'admin',
  adminRoutes: [{ path: '/', router: adminRouter }],
};
