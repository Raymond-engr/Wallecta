import { z } from 'zod';
import { alertOps } from '../../common/utils/telegram';
import { logger } from '../../config/logger';
import { prisma } from '../../config/prisma';
import type { Transaction, WebhookEvent } from '../../generated/prisma/client';
import { getPaymentsProvider } from '../../providers/payments';
import { findUserIdByEmail } from './wallet.accounts';
import { DEDICATED_CHANNEL } from './wallet.funding.fees';
import { receiveDedicatedPayment, verifyDeposit } from './wallet.funding';
import { settlePayout } from './wallet.payout';
import { refundTransaction } from './wallet.refund';

type Result = 'handled' | 'ignored';

const envelope = z.object({ event: z.string(), data: z.unknown() });
const charge = z.object({
  reference: z.string().min(1),
  channel: z.string().nullish(),
  authorization: z.object({ channel: z.string().nullish() }).nullish(),
});
const transfer = z.object({
  reference: z.string().min(1),
  transfer_code: z.string().nullish(),
});
const assigned = z.object({
  customer: z.object({
    customer_code: z.string(),
    email: z.string().nullish(),
  }),
  dedicated_account: z.object({
    account_name: z.string(),
    account_number: z.string(),
    bank: z.object({ name: z.string() }),
  }),
});

/** Our payout references are uppercase; Paystack sends back the lowercase form it was given. */
async function findPayout(reference: string): Promise<Transaction | null> {
  return prisma.transaction.findFirst({
    where: {
      category: 'WITHDRAWAL',
      reference: { in: [reference, reference.toUpperCase()] },
    },
  });
}

async function onCharge(data: unknown): Promise<Result> {
  const parsed = charge.safeParse(data);
  if (!parsed.success) return 'ignored';
  const { reference } = parsed.data;
  const deposit = await prisma.transaction.findFirst({
    where: { reference, category: 'DEPOSIT' },
  });
  // Whatever the webhook says, what is credited is what Paystack answers when asked.
  if (deposit) {
    await verifyDeposit(deposit);
    return 'handled';
  }
  const channel = parsed.data.authorization?.channel ?? parsed.data.channel;
  if (channel !== DEDICATED_CHANNEL) return 'ignored';
  const verified = await getPaymentsProvider().verifyTransaction(reference);
  return receiveDedicatedPayment(verified);
}

async function onTransfer(
  type: 'transfer.success' | 'transfer.failed' | 'transfer.reversed',
  data: unknown
): Promise<Result> {
  const parsed = transfer.safeParse(data);
  if (!parsed.success) return 'ignored';
  const t = await findPayout(parsed.data.reference);
  if (!t) return 'ignored';
  const providerRef = parsed.data.transfer_code ?? undefined;
  if (type === 'transfer.success') {
    await settlePayout(t.id, { status: 'success', providerRef });
    return 'handled';
  }
  if (type === 'transfer.reversed' && t.status === 'SUCCESS') {
    // Paystack could not credit the bank after saying it had: the user gets the money back.
    await refundTransaction(t.id, { reason: 'Paystack reversed the transfer' });
    await alertOps(
      'A payout was reversed after it succeeded',
      [`reference: ${t.reference}`],
      `payout-reversed-${t.id}`
    );
    return 'handled';
  }
  await settlePayout(t.id, {
    status: 'failed',
    reason:
      type === 'transfer.reversed'
        ? 'Paystack reversed the transfer'
        : 'Paystack could not complete the transfer',
    providerRef,
  });
  return 'handled';
}

async function onDedicatedAccount(data: unknown): Promise<Result> {
  const parsed = assigned.safeParse(data);
  if (!parsed.success) return 'ignored';
  const { customer, dedicated_account: account } = parsed.data;
  const known = await prisma.virtualBankAccount.findUnique({
    where: { accountNumber: account.account_number },
  });
  if (known) return 'handled';
  const userId = customer.email
    ? await findUserIdByEmail(customer.email)
    : null;
  if (!userId) {
    await alertOps(
      'A dedicated account was assigned to a customer we cannot match',
      [`customer: ${customer.customer_code}`],
      `dva-assign-${customer.customer_code}`
    );
    return 'ignored';
  }
  await prisma.virtualBankAccount.create({
    data: {
      userId,
      bankName: account.bank.name,
      accountNumber: account.account_number,
      accountName: account.account_name,
      providerRef: customer.customer_code,
    },
  });
  return 'handled';
}

/**
 * Paystack events (ARCHITECTURE section 9). The signature was checked on the raw bytes before the
 * event was stored. Safe to run twice: every step is conditional on the state it finds. A thrown
 * error makes the webhook worker retry, so a verify that fails (Paystack down) is simply retried.
 */
export async function handlePaystackEvent(
  event: WebhookEvent
): Promise<Result> {
  const body = envelope.safeParse(event.payload);
  if (!body.success) return 'ignored';
  switch (body.data.event) {
    case 'charge.success':
      return onCharge(body.data.data);
    case 'transfer.success':
    case 'transfer.failed':
    case 'transfer.reversed':
      return onTransfer(body.data.event, body.data.data);
    case 'dedicatedaccount.assign.success':
      return onDedicatedAccount(body.data.data);
    case 'dedicatedaccount.assign.failed':
      await alertOps(
        'Paystack could not assign a dedicated account',
        [`event: ${event.id}`],
        `dva-failed-${event.id}`
      );
      return 'handled';
    default:
      logger.info('Paystack event ignored', { type: body.data.event });
      return 'ignored';
  }
}
