import type { AppModule } from '../../common/types/app-module';
import { supportAdminRouter } from './support.admin.routes';
import { supportRouter } from './support.routes';

export { createTicket } from './support.service';
export type { NewTicket } from './support.service';

export const supportModule: AppModule = {
  name: 'support',
  routes: [{ path: '/support', router: supportRouter }],
  adminRoutes: [{ path: '/support/tickets', router: supportAdminRouter }],
};
