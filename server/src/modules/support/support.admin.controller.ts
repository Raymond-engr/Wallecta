import type { Request, Response } from 'express';
import { getValidated } from '../../common/middleware';
import { pageMeta } from '../../common/utils/pagination';
import { sendSuccess } from '../../common/utils/response';
import {
  adminListTicketsSchema,
  resolveTicketSchema,
  ticketParamsSchema,
} from './support.schema';
import {
  claimTicket,
  listTickets,
  resolveTicket,
} from './support.admin.service';

export async function list(req: Request, res: Response) {
  const { query } = getValidated(req, adminListTicketsSchema);
  const { items, total } = await listTickets(query);
  sendSuccess(res, {
    message: 'Support tickets',
    data: items,
    meta: pageMeta(query, total),
  });
}

export async function assign(req: Request, res: Response) {
  const { params } = getValidated(req, ticketParamsSchema);
  const ticket = await claimTicket(params.id, req.auth!.userId);
  sendSuccess(res, { message: 'Ticket assigned to you', data: ticket });
}

export async function resolve(req: Request, res: Response) {
  const { params, body } = getValidated(req, resolveTicketSchema);
  const ticket = await resolveTicket(
    params.id,
    { id: req.auth!.userId, ip: req.ip },
    body
  );
  sendSuccess(res, { message: 'Ticket closed', data: ticket });
}
