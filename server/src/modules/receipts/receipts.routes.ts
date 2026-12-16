import { Router } from 'express';
import { rateLimit, requireAuth, validate } from '../../common/middleware';
import { pdf, show } from './receipts.controller';
import { receiptParamsSchema } from './receipts.schema';

export const receiptsRouter = Router();

const limit = rateLimit({
  name: 'receipts',
  limit: 60,
  windowSec: 60,
  by: 'user',
});

receiptsRouter.get(
  '/:reference',
  limit,
  requireAuth,
  validate(receiptParamsSchema),
  show
);
receiptsRouter.get(
  '/:reference/pdf',
  limit,
  requireAuth,
  validate(receiptParamsSchema),
  pdf
);
