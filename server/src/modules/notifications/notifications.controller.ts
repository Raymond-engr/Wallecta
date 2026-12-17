import type { Request, Response } from 'express';
import { getValidated } from '../../common/middleware';
import { pageMeta } from '../../common/utils/pagination';
import { sendSuccess } from '../../common/utils/response';
import {
  listNotificationsSchema,
  markReadSchema,
} from './notifications.schema';
import {
  listNotifications,
  markNotificationRead,
} from './notifications.service';

export async function list(req: Request, res: Response) {
  const { query } = getValidated(req, listNotificationsSchema);
  const { items, total } = await listNotifications(req.auth!.userId, query);
  sendSuccess(res, {
    message: 'Notifications',
    data: items,
    meta: pageMeta(query, total),
  });
}

export async function markRead(req: Request, res: Response) {
  const { params } = getValidated(req, markReadSchema);
  const notification = await markNotificationRead(req.auth!.userId, params.id);
  sendSuccess(res, {
    message: 'Notification marked as read',
    data: notification,
  });
}
