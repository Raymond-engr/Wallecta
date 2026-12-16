import { AppError, zodToDetails } from '../../common/errors';
import { pageArgs, type PaginationQuery } from '../../common/utils/pagination';
import { alertOps } from '../../common/utils/telegram';
import { prisma } from '../../config/prisma';
import type {
  SupportTicket,
  SupportTicketStatus,
  SupportTicketType,
} from '../../generated/prisma/client';
import { getTransaction } from '../wallet';
import { newTicketSchema } from './support.schema';

// CONTRACTS section 9.

export type NewTicket = {
  type: SupportTicketType;
  message: string;
  transactionId?: string;
  flightBookingId?: string;
};

const ACTIVE: SupportTicketStatus[] = ['OPEN', 'IN_PROGRESS'];

/**
 * A flight booking is owned by the flights module, which has no public lookup yet, so this one
 * read of its table stays here. It only proves the booking is the caller's. When flights exports an
 * ownership check, replace the body and keep the function (see the handoff, Requests).
 */
async function assertOwnsFlightBooking(
  userId: string,
  flightBookingId: string
): Promise<void> {
  const booking = await prisma.flightBooking.findFirst({
    where: { id: flightBookingId, userId },
    select: { id: true },
  });
  if (!booking) throw new AppError('NOT_FOUND', 'Flight booking not found');
}

/**
 * Opens a support ticket for the user and alerts ops. A transaction or booking the user does not own
 * is NOT_FOUND. Asking again about the same transaction or booking, with the same type, while that
 * ticket is still open returns the ticket that exists instead of opening a second one (and alerts nobody).
 */
export async function createTicket(
  userId: string,
  input: NewTicket
): Promise<SupportTicket> {
  const parsed = newTicketSchema.safeParse(input);
  if (!parsed.success)
    throw new AppError(
      'VALIDATION_ERROR',
      undefined,
      zodToDetails(parsed.error)
    );
  const { type, message, transactionId, flightBookingId } = parsed.data;

  if (transactionId) await getTransaction(userId, transactionId);
  if (flightBookingId) await assertOwnsFlightBooking(userId, flightBookingId);

  if (transactionId || flightBookingId) {
    const existing = await prisma.supportTicket.findFirst({
      where: {
        userId,
        type,
        status: { in: ACTIVE },
        transactionId: transactionId ?? null,
        flightBookingId: flightBookingId ?? null,
      },
      orderBy: { createdAt: 'desc' },
    });
    if (existing) return existing;
  }

  const ticket = await prisma.supportTicket.create({
    data: {
      userId,
      type,
      message,
      ...(transactionId && { transactionId }),
      ...(flightBookingId && { flightBookingId }),
    },
  });
  // Ids and the type only: the message is the user's words and stays out of the chat.
  await alertOps(
    'New support ticket',
    [
      `type: ${type}`,
      `ticket: ${ticket.id}`,
      ...(transactionId ? [`transaction: ${transactionId}`] : []),
      ...(flightBookingId ? [`flight booking: ${flightBookingId}`] : []),
    ],
    `support-ticket-${ticket.id}`
  );
  return ticket;
}

/** What a user sees of their own ticket: never who on the team is handling it. */
export type PublicTicket = {
  id: string;
  type: SupportTicketType;
  status: SupportTicketStatus;
  message: string;
  resolution: string | null;
  transactionId: string | null;
  flightBookingId: string | null;
  createdAt: string;
  updatedAt: string;
};

export function toPublicTicket(ticket: SupportTicket): PublicTicket {
  return {
    id: ticket.id,
    type: ticket.type,
    status: ticket.status,
    message: ticket.message,
    resolution: ticket.resolution,
    transactionId: ticket.transactionId,
    flightBookingId: ticket.flightBookingId,
    createdAt: ticket.createdAt.toISOString(),
    updatedAt: ticket.updatedAt.toISOString(),
  };
}

export async function listMyTickets(
  userId: string,
  query: PaginationQuery & { status?: SupportTicketStatus | undefined }
): Promise<{ items: PublicTicket[]; total: number }> {
  const where = { userId, ...(query.status && { status: query.status }) };
  const [rows, total] = await Promise.all([
    prisma.supportTicket.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      ...pageArgs(query),
    }),
    prisma.supportTicket.count({ where }),
  ]);
  return { items: rows.map(toPublicTicket), total };
}
