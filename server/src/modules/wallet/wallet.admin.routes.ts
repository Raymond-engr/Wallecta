import { Router } from 'express';
import {
  idempotent,
  rateLimit,
  requireRole,
  validate,
} from '../../common/middleware';
import * as c from './wallet.admin.controller';
import * as s from './wallet.schema';

/** Mounted under /api/v1/admin/wallet, behind requireAuth and a staff role. Money here is FINANCE_OPS only. */
export const walletAdminRouter = Router();

const read = rateLimit({
  name: 'admin-wallet-read',
  limit: 120,
  windowSec: 60,
  by: 'user',
});
const write = rateLimit({
  name: 'admin-wallet-write',
  limit: 30,
  windowSec: 60,
  by: 'user',
});
const finance = requireRole('FINANCE_OPS');

walletAdminRouter.get(
  '/transactions',
  read,
  finance,
  validate({ query: s.adminListQuery }),
  c.listAll
);
walletAdminRouter.get(
  '/transactions/:id',
  read,
  finance,
  validate({ params: s.idParams }),
  c.getOne
);
walletAdminRouter.post(
  '/transactions/:id/retry',
  write,
  finance,
  validate({ params: s.idParams, body: s.adminReasonBody }),
  idempotent(),
  c.retry
);
walletAdminRouter.post(
  '/transactions/:id/refund',
  write,
  finance,
  validate({ params: s.idParams, body: s.adminReasonBody }),
  idempotent(),
  c.refund
);
walletAdminRouter.post(
  '/adjustments',
  write,
  finance,
  validate({ body: s.adjustmentBody }),
  idempotent(),
  c.adjust
);
walletAdminRouter.post(
  '/withdrawals/:id/approve',
  write,
  finance,
  validate({ params: s.idParams }),
  idempotent(),
  c.approve
);
walletAdminRouter.post(
  '/withdrawals/:id/reject',
  write,
  finance,
  validate({ params: s.idParams, body: s.adminReasonBody }),
  idempotent(),
  c.reject
);
