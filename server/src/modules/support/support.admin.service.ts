import { AppError } from '../../common/errors';
import { pageArgs, type PaginationQuery } from '../../common/utils/pagination';
import { writeAudit } from '../../common/utils/audit';
import { logger } from '../../config/logger';
import { prisma } from '../../config/prisma';
import type {
  SupportTicket,
  SupportTicketStatus,
  SupportTicketType,
} from '../../generated/prisma/client';
import { enqueueNotification } from '../../queues';
import { NOTIFICATION_TYPES } from '../notifications';

type TicketFilters = PaginationQuery & {
  status?: SupportTicketStatus | undefined;
  type?: SupportTicketType | undefined;
  userId?: string | undefined;
};

export async function listTickets(
  query: TicketFilters
): Promise<{ items: SupportTicket[]; total: number }> {
  const where = {
    ...(query.status && { status: query.status }),
    ...(query.type && { type: query.type }),
    ...(query.userId && { userId: query.userId }),
  };
  const [items, total] = await Promise.all([
    // Oldest first: the queue staff work through.
    prisma.supportTicket.findMany({
      where,
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      ...pageArgs(query),
    }),
    prisma.supportTicket.count({ where }),
  ]);
  return { items, total };
}

const WORDING: Record<
  'IN_PROGRESS' | 'RESOLVED' | 'REJECTED',
  { title: string; body: string }
> = {
  IN_PROGRESS: {
    title: 'Support request in progress',
    body: 'A member of our team is working on your support request.',
  },
  RESOLVED: {
    title: 'Support request resolved',
    body: 'Your support request was resolved. Open the app to read our response.',
  },
  REJECTED: {
    title: 'Support request closed',
    body: 'We could not approve your support request. Open the app to read why.',
  },
};

/** The text of the answer stays in the app: a push shows on a lock screen. A failed enqueue never undoes the change. */
async function tellUser(
  ticket: SupportTicket,
  status: keyof typeof WORDING
): Promise<void> {
  try {
    await enqueueNotification(
      {
        userId: ticket.userId,
        type: NOTIFICATION_TYPES.SUPPORT_TICKET_UPDATED,
        ...WORDING[status],
        data: { ticketId: ticket.id, status },
      },
      { jobId: `support-${ticket.id}-${status}` }
    );
  } catch (error) {
    logger.error('Could not queue the support ticket update', {
      ticketId: ticket.id,
      message: error instanceof Error ? error.message : 'unknown',
    });
  }
}

async function getOrThrow(id: string): Promise<SupportTicket> {
  const ticket = await prisma.supportTicket.findUnique({ where: { id } });
  if (!ticket) throw new AppError('NOT_FOUND', 'Support ticket not found');
  return ticket;
}

/**
 * Staff take an open ticket. Taking one you already hold is fine; one held by a colleague or
 * already closed is CONFLICT. Two people clicking at once: one wins.
 */
export async function claimTicket(
  id: string,
  actorId: string
): Promise<SupportTicket> {
  const { count } = await prisma.supportTicket.updateMany({
    where: { id, status: 'OPEN' },
    data: { status: 'IN_PROGRESS', handledById: actorId },
  });
  const ticket = await getOrThrow(id);
  if (count === 1) {
    await tellUser(ticket, 'IN_PROGRESS');
    return ticket;
  }
  if (ticket.status === 'IN_PROGRESS' && ticket.handledById === actorId)
    return ticket;
  throw new AppError(
    'CONFLICT',
    'This ticket is already being handled or closed'
  );
}

/**
 * Closes an open or in-progress ticket as RESOLVED or REJECTED. The reason is the answer the user
 * reads and is kept in an audit row written in the same transaction. A closed ticket is final.
 */
export async function resolveTicket(
  id: string,
  actor: { id: string; ip?: string | undefined },
  input: { outcome: 'RESOLVED' | 'REJECTED'; reason: string }
): Promise<SupportTicket> {
  const ticket = await prisma.$transaction(async (tx) => {
    const before = await tx.supportTicket.findUnique({ where: { id } });
    if (!before) throw new AppError('NOT_FOUND', 'Support ticket not found');
    const { count } = await tx.supportTicket.updateMany({
      where: { id, status: { in: ['OPEN', 'IN_PROGRESS'] } },
      data: {
        status: input.outcome,
        resolution: input.reason,
        handledById: actor.id,
      },
    });
    if (count === 0)
      throw new AppError('CONFLICT', 'This ticket is already closed');
    await writeAudit(tx, {
      actorId: actor.id,
      action: 'support.ticket.resolve',
      entityType: 'SupportTicket',
      entityId: id,
      reason: input.reason,
      before: { status: before.status, handledById: before.handledById },
      after: { status: input.outcome, handledById: actor.id },
      ...(actor.ip && { ip: actor.ip }),
    });
    return tx.supportTicket.findUniqueOrThrow({ where: { id } });
  });
  await tellUser(ticket, input.outcome);
  return ticket;
}
