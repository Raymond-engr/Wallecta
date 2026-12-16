import { Router } from 'express';
import { rateLimit, requireAuth, validate } from '../../common/middleware';
import { listMine } from './support.controller';
import { listMyTicketsSchema } from './support.schema';

export const supportRouter = Router();

supportRouter.get(
  '/tickets',
  rateLimit({ name: 'support', limit: 60, windowSec: 60, by: 'user' }),
  requireAuth,
  validate(listMyTicketsSchema),
  listMine
);
