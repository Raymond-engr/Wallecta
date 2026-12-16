import { notImplemented } from '../../common/utils/not-implemented';
import type {
  SupportTicket,
  SupportTicketType,
} from '../../generated/prisma/client';

// CONTRACTS section 9. Typed stub: the support agent replaces the body and keeps the signature.

export type NewTicket = {
  type: SupportTicketType;
  message: string;
  transactionId?: string;
  flightBookingId?: string;
};

/** Opens a support ticket for a user, for example a flight change or a refund request. */
export const createTicket: (
  userId: string,
  input: NewTicket
) => Promise<SupportTicket> = () => notImplemented('support.createTicket');
