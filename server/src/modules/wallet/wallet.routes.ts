import { Router } from 'express';
import {
  idempotent,
  rateLimit,
  requireAuth,
  requireFeature,
  requireKycTier,
  requirePin,
  validate,
} from '../../common/middleware';
import * as c from './wallet.controller';
import * as s from './wallet.schema';

export const walletRouter = Router();

const read = rateLimit({
  name: 'wallet-read',
  limit: 120,
  windowSec: 60,
  by: 'user',
});
const lookup = rateLimit({
  name: 'wallet-lookup',
  limit: 20,
  windowSec: 60,
  by: 'user',
});
const money = rateLimit({
  name: 'wallet-money',
  limit: 30,
  windowSec: 60,
  by: 'user',
});
const otp = rateLimit({
  name: 'wallet-otp',
  limit: 5,
  windowSec: 3600,
  by: 'user',
});

walletRouter.get('/', read, requireAuth, c.getWallet);
walletRouter.get(
  '/transactions',
  read,
  requireAuth,
  validate({ query: s.listTransactionsQuery }),
  c.listMyTransactions
);
walletRouter.get(
  '/transactions/:id',
  read,
  requireAuth,
  validate({ params: s.idParams }),
  c.getMyTransaction
);
walletRouter.get('/banks', read, requireAuth, c.getBanks);
walletRouter.post(
  '/resolve-account',
  lookup,
  requireAuth,
  validate({ body: s.resolveAccountBody }),
  c.resolveAccount
);

walletRouter.post(
  '/fund/initialize',
  money,
  requireAuth,
  validate({ body: s.fundInitializeBody }),
  idempotent(),
  c.initializeFundingHandler
);
walletRouter.get(
  '/fund/verify',
  read,
  requireAuth,
  validate({ query: s.fundVerifyQuery }),
  c.verifyFundingHandler
);

walletRouter.get(
  '/virtual-account',
  read,
  requireAuth,
  c.getVirtualAccountHandler
);
walletRouter.post(
  '/virtual-account',
  money,
  requireAuth,
  requireFeature('dedicatedVirtualAccounts'),
  requireKycTier(1),
  c.createVirtualAccountHandler
);

walletRouter.post(
  '/withdraw/otp',
  otp,
  requireAuth,
  requireKycTier(1),
  c.requestWithdrawalOtp
);
walletRouter.post(
  '/withdraw',
  money,
  requireAuth,
  requireKycTier(1),
  validate({ body: s.withdrawBody }),
  requirePin,
  idempotent(),
  c.withdraw
);
walletRouter.post(
  '/p2p',
  money,
  requireAuth,
  requireKycTier(1),
  validate({ body: s.p2pBody }),
  requirePin,
  idempotent(),
  c.sendP2P
);
