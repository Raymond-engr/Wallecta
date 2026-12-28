import { prisma } from '../../config/prisma';
import { registerReceiptSource, type ReceiptLine } from '../receipts';
import { getDisplayNames } from './wallet.accounts';

const CHANNEL_WORDS: Record<string, string> = {
  card: 'Card',
  bank: 'Bank account',
  bank_transfer: 'Bank transfer',
  ussd: 'USSD',
  dedicated_nuban: 'Transfer to your dedicated account',
  qr: 'QR code',
  apple_pay: 'Apple Pay',
};

const text = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() ? value.trim() : undefined;

const lines = (...entries: [string, string | undefined][]): ReceiptLine[] =>
  entries.flatMap(([label, value]) => (value ? [{ label, value }] : []));

/** The receipt PDF is Latin-1, so the number is masked with asterisks. */
const mask = (accountNumber: string) =>
  `${'*'.repeat(Math.max(accountNumber.length - 4, 0))}${accountNumber.slice(-4)}`;

// Each source reads only rows that belong to the transaction it was given, for its owner.
registerReceiptSource('WITHDRAWAL', async (tx) => {
  const w = await prisma.withdrawal.findFirst({
    where: { transactionId: tx.id, userId: tx.userId },
    select: { bankName: true, accountName: true, accountNumber: true },
  });
  if (!w) return null;
  return {
    details: lines(
      ['Bank', w.bankName],
      ['Account name', w.accountName],
      ['Account number', mask(w.accountNumber)]
    ),
  };
});

registerReceiptSource('P2P', async (tx) => {
  const row = await prisma.transaction.findFirst({
    where: { id: tx.id, userId: tx.userId },
    select: { direction: true, counterpartyUserId: true, metadata: true },
  });
  if (!row) return null;
  const names = await getDisplayNames(
    row.counterpartyUserId ? [row.counterpartyUserId] : []
  );
  const other = row.counterpartyUserId
    ? names.get(row.counterpartyUserId)
    : undefined;
  const meta = (row.metadata ?? {}) as Record<string, unknown>;
  return {
    details: lines(
      [
        row.direction === 'DEBIT' ? 'Sent to' : 'Received from',
        other ? `${other.name} (@${other.username})` : undefined,
      ],
      ['Note', text(meta.note)]
    ),
  };
});

registerReceiptSource('DEPOSIT', async (tx) => {
  const row = await prisma.transaction.findFirst({
    where: { id: tx.id, userId: tx.userId },
    select: { metadata: true },
  });
  const channel = text(
    ((row?.metadata ?? {}) as Record<string, unknown>).channel
  );
  return {
    details: lines([
      'Paid with',
      channel ? (CHANNEL_WORDS[channel] ?? channel) : undefined,
    ]),
  };
});
