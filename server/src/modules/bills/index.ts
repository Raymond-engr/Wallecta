import type { AppModule } from '../../common/types/app-module';
import { billsRouter } from './bills.routes';

export const billsModule: AppModule = {
  name: 'bills',
  routes: [{ path: '/bills', router: billsRouter }],
};
