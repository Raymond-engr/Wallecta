import { Router } from 'express';
import { requireRole, validate } from '../../common/middleware';
import { assign, list, resolve } from './support.admin.controller';
import {
  adminListTicketsSchema,
  resolveTicketSchema,
  ticketParamsSchema,
} from './support.schema';

/** Mounted under /api/v1/admin/support/tickets, behind requireAuth and a staff role. SUPER_ADMIN always passes. */
export const supportAdminRouter = Router();

const staff = requireRole('KYC_SUPPORT', 'FINANCE_OPS');

supportAdminRouter.get('/', staff, validate(adminListTicketsSchema), list);
supportAdminRouter.post(
  '/:id/assign',
  staff,
  validate(ticketParamsSchema),
  assign
);
supportAdminRouter.post(
  '/:id/resolve',
  staff,
  validate(resolveTicketSchema),
  resolve
);
