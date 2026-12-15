import type { AppModule } from '../../common/types/app-module';
import { supportRouter } from './support.routes';

export const supportModule: AppModule = {
  name: 'support',
  routes: [{ path: '/support', router: supportRouter }],
};
