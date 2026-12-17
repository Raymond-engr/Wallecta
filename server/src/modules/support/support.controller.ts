import type { Request, Response } from 'express';
import { getValidated } from '../../common/middleware';
import { pageMeta } from '../../common/utils/pagination';
import { sendSuccess } from '../../common/utils/response';
import { listMyTicketsSchema } from './support.schema';
import { listMyTickets } from './support.service';

export async function listMine(req: Request, res: Response) {
  const { query } = getValidated(req, listMyTicketsSchema);
  const { items, total } = await listMyTickets(req.auth!.userId, query);
  sendSuccess(res, {
    message: 'Support tickets',
    data: items,
    meta: pageMeta(query, total),
  });
}
