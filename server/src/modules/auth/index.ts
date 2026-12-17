import type { AppModule } from '../../common/types/app-module';
import { authRouter } from './auth.routes';

export const authModule: AppModule = {
  name: 'auth',
  routes: [{ path: '/auth', router: authRouter }],
};
