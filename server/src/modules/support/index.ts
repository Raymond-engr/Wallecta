import type { AppModule } from '../../common/types/app-module';
import { supportRouter } from './support.routes';

export { createTicket } from './support.service';
export type { NewTicket } from './support.service';

export const supportModule: AppModule = {
  name: 'support',
  routes: [{ path: '/support', router: supportRouter }],
};
