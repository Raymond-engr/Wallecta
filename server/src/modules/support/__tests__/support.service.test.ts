import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { AppError } from '../../../common/errors';
import { disconnectPrisma, prisma } from '../../../config/prisma';
import { disconnectRedis } from '../../../config/redis';
import type { User } from '../../../generated/prisma/client';
import { createUser, deleteUsers } from '../../../../tests/helpers/factories';
import { describeIntegration } from '../../../../tests/helpers/infra';

const mocks = vi.hoisted(() => ({
  getTransaction: vi.fn(),
  alertOps: vi.fn(),
}));
vi.mock('../../wallet', () => ({ getTransaction: mocks.getTransaction }));
vi.mock('../../../common/utils/telegram', () => ({
  alertOps: mocks.alertOps,
}));

import { createTicket, listMyTickets } from '../support.service';

let ada: User;
let bayo: User;

async function makeTransaction(userId: string) {
  return prisma.transaction.create({
    data: {
      userId,
      reference: `WLT-T-${randomUUID().slice(0, 8)}`,
      direction: 'DEBIT',
      category: 'FLIGHT',
      amountNgn: '1000.00',
    },
  });
}

async function makeBooking(userId: string) {
  const transaction = await makeTransaction(userId);
  return prisma.flightBooking.create({
    data: {
      userId,
      transactionId: transaction.id,
      tripType: 'ONE_WAY',
      originIata: 'LOS',
      destinationIata: 'ABV',
      departureDate: new Date(Date.now() + 86_400_000),
      airlineName: 'Test Air',
      passengersEncrypted: 'v1.x.y.z',
      baseFareNgn: '1000.00',
      markupNgn: '0.00',
      totalNgn: '1000.00',
    },
  });
}

beforeAll(async () => {
  [ada, bayo] = await Promise.all([createUser(), createUser()]);
});

afterAll(async () => {
  await deleteUsers([ada.id, bayo.id]);
  await disconnectPrisma();
  await disconnectRedis();
});

beforeEach(async () => {
  await prisma.supportTicket.deleteMany({});
  mocks.getTransaction.mockReset();
  mocks.getTransaction.mockResolvedValue({});
  mocks.alertOps.mockReset();
  mocks.alertOps.mockResolvedValue(undefined);
});

describeIntegration('createTicket', () => {
  it('opens a ticket for the user and alerts ops with ids only', async () => {
    const ticket = await createTicket(ada.id, {
      type: 'OTHER',
      message: '  My card was charged twice  ',
    });
    expect(ticket).toMatchObject({
      userId: ada.id,
      type: 'OTHER',
      status: 'OPEN',
      message: 'My card was charged twice',
      handledById: null,
    });
    expect(mocks.alertOps).toHaveBeenCalledTimes(1);
    const [title, lines] = mocks.alertOps.mock.calls[0] as [string, string[]];
    expect(title).toBe('New support ticket');
    expect(lines.join('\n')).toContain(ticket.id);
    expect(lines.join('\n')).not.toContain('charged twice');
  });

  it('refuses a bad message or id with the field named', async () => {
    const error = await createTicket(ada.id, {
      type: 'OTHER',
      message: 'hi',
      transactionId: 'nope',
    }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).code).toBe('VALIDATION_ERROR');
    const fields = ((error as AppError).details ?? []).map((d) => d.field);
    expect(fields).toEqual(
      expect.arrayContaining(['message', 'transactionId'])
    );
    expect(await prisma.supportTicket.count()).toBe(0);
    expect(mocks.alertOps).not.toHaveBeenCalled();
  });

  it('checks the transaction through the wallet and writes nothing when it is not theirs', async () => {
    const tx = await makeTransaction(bayo.id);
    mocks.getTransaction.mockRejectedValue(new AppError('NOT_FOUND'));
    await expect(
      createTicket(ada.id, {
        type: 'REFUND',
        message: 'Please refund this',
        transactionId: tx.id,
      })
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(mocks.getTransaction).toHaveBeenCalledWith(ada.id, tx.id);
    expect(await prisma.supportTicket.count()).toBe(0);
  });

  it("links the ticket to the caller's own transaction and booking", async () => {
    const booking = await makeBooking(ada.id);
    const ticket = await createTicket(ada.id, {
      type: 'FLIGHT_MODIFICATION',
      message: 'Move my flight to Friday',
      transactionId: booking.transactionId,
      flightBookingId: booking.id,
    });
    expect(ticket.transactionId).toBe(booking.transactionId);
    expect(ticket.flightBookingId).toBe(booking.id);
  });

  it("answers NOT_FOUND for somebody else's flight booking", async () => {
    const theirs = await makeBooking(bayo.id);
    await expect(
      createTicket(ada.id, {
        type: 'FLIGHT_MODIFICATION',
        message: 'Move this flight please',
        flightBookingId: theirs.id,
      })
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(await prisma.supportTicket.count()).toBe(0);
  });

  it('returns the open ticket instead of a second one for the same transaction and type', async () => {
    const tx = await makeTransaction(ada.id);
    const input = {
      type: 'REFUND' as const,
      message: 'Please refund this',
      transactionId: tx.id,
    };
    const first = await createTicket(ada.id, input);
    const again = await createTicket(ada.id, input);
    expect(again.id).toBe(first.id);
    expect(await prisma.supportTicket.count()).toBe(1);
    expect(mocks.alertOps).toHaveBeenCalledTimes(1);

    // A different type about the same transaction is a different request.
    const other = await createTicket(ada.id, { ...input, type: 'OTHER' });
    expect(other.id).not.toBe(first.id);

    // Once it is closed, asking again opens a new one.
    await prisma.supportTicket.update({
      where: { id: first.id },
      data: { status: 'RESOLVED' },
    });
    const reopened = await createTicket(ada.id, input);
    expect(reopened.id).not.toBe(first.id);
  });

  it('does not merge tickets that point at nothing', async () => {
    await createTicket(ada.id, { type: 'OTHER', message: 'First question' });
    await createTicket(ada.id, { type: 'OTHER', message: 'Second question' });
    expect(await prisma.supportTicket.count()).toBe(2);
  });
});

describeIntegration('listMyTickets', () => {
  it("lists only the caller's tickets, newest first, without the staff member", async () => {
    const mine = await createTicket(ada.id, {
      type: 'OTHER',
      message: 'My first question',
    });
    await createTicket(bayo.id, { type: 'OTHER', message: 'Not for Ada' });
    const second = await createTicket(ada.id, {
      type: 'OTHER',
      message: 'My second question',
    });
    await prisma.supportTicket.update({
      where: { id: mine.id },
      data: { status: 'IN_PROGRESS', handledById: bayo.id },
    });

    const all = await listMyTickets(ada.id, { page: 1, limit: 20 });
    expect(all.total).toBe(2);
    expect(all.items.map((t) => t.id)).toEqual([second.id, mine.id]);
    expect(all.items[1]).not.toHaveProperty('handledById');
    expect(all.items[1]).not.toHaveProperty('userId');

    const open = await listMyTickets(ada.id, {
      page: 1,
      limit: 20,
      status: 'OPEN',
    });
    expect(open.items.map((t) => t.id)).toEqual([second.id]);
  });
});
