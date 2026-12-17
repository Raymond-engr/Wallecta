import type { AppModule } from '../../common/types/app-module';
import { cryptoRouter } from './crypto.routes';

export const cryptoModule: AppModule = {
  name: 'crypto',
  routes: [{ path: '/crypto', router: cryptoRouter }],
};
