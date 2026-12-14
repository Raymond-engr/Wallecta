import type { AppModule } from '../../common/types/app-module';
import { esimsRouter } from './esims.routes';

export const esimsModule: AppModule = {
  name: 'esims',
  routes: [{ path: '/esims', router: esimsRouter }],
};
