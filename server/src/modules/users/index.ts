import type { AppModule } from '../../common/types/app-module';
import { startUsersWorkers } from './users.jobs';
import { accountRouter, usersRouter } from './users.routes';

// The job processor is public so tests and ops tooling can run a reset directly.
export { resetReviewSandbox } from './users.jobs';
export { findUserByHandle, getUserContact, setKycTier } from './users.service';
export type { UserContact, UserHandle } from './users.service';

export const usersModule: AppModule = {
  name: 'users',
  routes: [
    { path: '/users', router: usersRouter },
    { path: '/account', router: accountRouter },
  ],
  startWorkers: startUsersWorkers,
};
