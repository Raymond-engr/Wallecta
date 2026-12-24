import { Router } from 'express';
import { rateLimit, requireAuth, validate } from '../../common/middleware';
import { list, markRead } from './notifications.controller';
import {
  listNotificationsSchema,
  markReadSchema,
} from './notifications.schema';

export const notificationsRouter = Router();

const limit = rateLimit({
  name: 'notifications',
  limit: 120,
  windowSec: 60,
  by: 'user',
});

notificationsRouter.get(
  '/',
  limit,
  requireAuth,
  validate(listNotificationsSchema),
  list
);
notificationsRouter.post(
  '/:id/read',
  limit,
  requireAuth,
  validate(markReadSchema),
  markRead
);
