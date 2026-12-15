import type { AppModule } from '../../common/types/app-module';
import { usersRouter, accountRouter } from './users.routes';

export { findUserByHandle, getUserContact, setKycTier } from './users.service';
export type { UserContact, UserHandle } from './users.service';

export const usersModule: AppModule = {
  name: 'users',
  routes: [
    { path: '/users', router: usersRouter },
    { path: '/account', router: accountRouter },
  ],
};
