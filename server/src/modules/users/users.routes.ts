import { Router } from 'express';
import {
  rateLimit,
  requireAuth,
  requirePin,
  validate,
} from '../../common/middleware';
import {
  deleteAccountController,
  deletionConfirmController,
  deletionRequestController,
} from './users.account.controller';
import {
  createBeneficiaryController,
  deleteBeneficiaryController,
  getMeController,
  listBeneficiariesController,
  lookupController,
  pushTokenController,
  removePushTokenController,
  updateBeneficiaryController,
  updateMeController,
} from './users.controller';
import {
  beneficiaryParams,
  createBeneficiarySchemas,
  deleteAccountSchemas,
  deletionConfirmSchemas,
  deletionRequestSchemas,
  listBeneficiariesSchemas,
  lookupSchemas,
  pushTokenSchemas,
  removePushTokenSchemas,
  updateBeneficiarySchemas,
  updateProfileSchemas,
} from './users.schema';

export const usersRouter = Router();
export const accountRouter = Router();

const HOUR = 60 * 60;

usersRouter.get('/me', requireAuth, getMeController);
usersRouter.patch(
  '/me',
  rateLimit({ name: 'users-profile', limit: 20, windowSec: HOUR, by: 'user' }),
  requireAuth,
  validate(updateProfileSchemas),
  updateMeController
);

// Anyone signed in can ask, so it is the account-finder to guard: a person sending money needs a
// handful of lookups an hour, a scraper needs thousands.
usersRouter.get(
  '/lookup',
  rateLimit({
    name: 'users-lookup',
    limit: 30,
    windowSec: 10 * 60,
    by: 'user',
  }),
  requireAuth,
  validate(lookupSchemas),
  lookupController
);

usersRouter.post(
  '/push-token',
  rateLimit({
    name: 'users-push-token',
    limit: 20,
    windowSec: HOUR,
    by: 'user',
  }),
  requireAuth,
  validate(pushTokenSchemas),
  pushTokenController
);

usersRouter.delete(
  '/push-token',
  rateLimit({
    name: 'users-push-token-remove',
    limit: 20,
    windowSec: HOUR,
    by: 'user',
  }),
  requireAuth,
  validate(removePushTokenSchemas),
  removePushTokenController
);

usersRouter.get(
  '/beneficiaries',
  requireAuth,
  validate(listBeneficiariesSchemas),
  listBeneficiariesController
);
usersRouter.post(
  '/beneficiaries',
  requireAuth,
  validate(createBeneficiarySchemas),
  createBeneficiaryController
);
usersRouter.patch(
  '/beneficiaries/:id',
  requireAuth,
  validate(updateBeneficiarySchemas),
  updateBeneficiaryController
);
usersRouter.delete(
  '/beneficiaries/:id',
  requireAuth,
  validate(beneficiaryParams),
  deleteBeneficiaryController
);

// DELETE /account: validation first (a malformed request must not burn a PIN try), then the PIN.
accountRouter.delete(
  '/',
  rateLimit({ name: 'account-delete', limit: 5, windowSec: HOUR, by: 'user' }),
  requireAuth,
  validate(deleteAccountSchemas),
  requirePin,
  deleteAccountController
);
accountRouter.post(
  '/deletion-request',
  rateLimit({
    name: 'account-deletion-request',
    limit: 5,
    windowSec: HOUR,
    by: 'ip',
  }),
  validate(deletionRequestSchemas),
  deletionRequestController
);
accountRouter.post(
  '/deletion-confirm',
  rateLimit({
    name: 'account-deletion-confirm',
    limit: 10,
    windowSec: 15 * 60,
    by: 'ip',
  }),
  validate(deletionConfirmSchemas),
  deletionConfirmController
);
