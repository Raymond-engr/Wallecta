import { z } from 'zod';
import { paginationSchema } from '../../common/utils/pagination';

const TICKET_TYPES = ['FLIGHT_MODIFICATION', 'REFUND', 'OTHER'] as const;
const TICKET_STATUSES = [
  'OPEN',
  'IN_PROGRESS',
  'RESOLVED',
  'REJECTED',
] as const;

/** What `createTicket` accepts. Other modules call it directly, so it is checked here, not only at a route. */
export const newTicketSchema = z.object({
  type: z.enum(TICKET_TYPES),
  message: z.string().trim().min(5).max(2000),
  transactionId: z.uuid().optional(),
  flightBookingId: z.uuid().optional(),
});

export const listMyTicketsSchema = {
  query: paginationSchema.extend({
    status: z.enum(TICKET_STATUSES).optional(),
  }),
};

export const adminListTicketsSchema = {
  query: paginationSchema.extend({
    status: z.enum(TICKET_STATUSES).optional(),
    type: z.enum(TICKET_TYPES).optional(),
    userId: z.uuid().optional(),
  }),
};

export const ticketParamsSchema = { params: z.object({ id: z.uuid() }) };

export const resolveTicketSchema = {
  params: z.object({ id: z.uuid() }),
  body: z.object({
    outcome: z.enum(['RESOLVED', 'REJECTED']).default('RESOLVED'),
    // Shown to the user as the answer, and kept in the audit row.
    reason: z.string().trim().min(3).max(1000),
  }),
};
