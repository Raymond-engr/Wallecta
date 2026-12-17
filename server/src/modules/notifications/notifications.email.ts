import {
  renderGenericEmail,
  renderPinLockedEmail,
  renderSupportTicketEmail,
  renderWithdrawalCompletedEmail,
  renderWithdrawalQueuedEmail,
  type RenderedEmail,
} from '../../templates';
import { NOTIFICATION_TYPES } from './notifications.catalog';

type EmailInput = {
  type: string;
  firstName: string;
  title: string;
  body: string;
  data?: Record<string, string | number | boolean | null> | undefined;
};

const text = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() ? value : undefined;

const TICKET_STATUSES = ['IN_PROGRESS', 'RESOLVED', 'REJECTED'] as const;

/** Picks the template for a notification type; anything unknown is a plain title-and-body email. */
export function renderNotificationEmail(input: EmailInput): RenderedEmail {
  const { firstName } = input;
  const reference = text(input.data?.reference);
  const amount = text(input.data?.amount);
  switch (input.type) {
    case NOTIFICATION_TYPES.PIN_LOCKED:
      return renderPinLockedEmail({ firstName });
    case NOTIFICATION_TYPES.WITHDRAWAL_QUEUED:
      return renderWithdrawalQueuedEmail({
        firstName,
        ...(amount && { amount }),
        ...(reference && { reference }),
      });
    case NOTIFICATION_TYPES.WITHDRAWAL_COMPLETED:
      return renderWithdrawalCompletedEmail({
        firstName,
        ...(amount && { amount }),
        ...(reference && { reference }),
      });
    case NOTIFICATION_TYPES.SUPPORT_TICKET_UPDATED: {
      const status = TICKET_STATUSES.find((s) => s === input.data?.status);
      if (status)
        return renderSupportTicketEmail({
          firstName,
          status,
          ...(reference && { reference }),
        });
      return renderGenericEmail(input);
    }
    default:
      return renderGenericEmail(input);
  }
}
