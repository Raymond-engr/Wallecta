import type { AppModule } from '../../common/types/app-module';
import { flightsRouter } from './flights.routes';

export const flightsModule: AppModule = {
  name: 'flights',
  routes: [{ path: '/flights', router: flightsRouter }],
};
