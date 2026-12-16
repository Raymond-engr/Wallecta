import request from 'supertest';
import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { createApp } from '../../../app';
import { disconnectPrisma, prisma } from '../../../config/prisma';
import { disconnectRedis } from '../../../config/redis';
import type { User } from '../../../generated/prisma/client';
import {
  createUser,
  deleteUsers,
  signIn,
} from '../../../../tests/helpers/factories';
import { describeIntegration } from '../../../../tests/helpers/infra';

const mocks = vi.hoisted(() => ({ enqueueNotification: vi.fn() }));
vi.mock('../../../queues', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  enqueueNotification: mocks.enqueueNotification,
}));

const app = createApp();
let owner: User;
let other: User;
let support: User;
let finance: User;
let admin: User;
const tokens = new Map<string, string>();
const as = (user: User) => ({ Authorization: `Bearer ${tokens.get(user.id)}` });

const openTicket = (userId: string, message = 'Please help me') =>
  prisma.supportTicket.create({ data: { userId, type: 'OTHER', message } });

beforeAll(async () => {
  [owner, other, support, finance, admin] = await Promise.all([
    createUser(),
    createUser(),
    createUser({ role: 'KYC_SUPPORT' }),
    createUser({ role: 'FINANCE_OPS' }),
    createUser({ role: 'SUPER_ADMIN' }),
  ]);
  for (const user of [owner, other, support, finance, admin])
    tokens.set(user.id, (await signIn(user)).token);
});

afterAll(async () => {
  await deleteUsers([owner.id]);
  await disconnectPrisma();
  await disconnectRedis();
});

beforeEach(async () => {
  await prisma.auditLog.deleteMany({});
  await prisma.supportTicket.deleteMany({});
  mocks.enqueueNotification.mockReset();
  mocks.enqueueNotification.mockResolvedValue(undefined);
});

describeIntegration('admin ticket routes: working a ticket', () => {
  it('lists oldest first and filters by status, type and user', async () => {
    const first = await openTicket(owner.id, 'First one');
    const second = await openTicket(other.id, 'Second one');
    await prisma.supportTicket.update({
      where: { id: second.id },
      data: { status: 'IN_PROGRESS', type: 'REFUND' },
    });
    const all = await request(app)
      .get('/api/v1/admin/support/tickets')
      .set(as(support));
    expect(all.body.data.map((t: { id: string }) => t.id)).toEqual([
      first.id,
      second.id,
    ]);
    expect(all.body.data[0]).toHaveProperty('userId', owner.id);
    expect(all.body.meta.total).toBe(2);
    const byStatus = await request(app)
      .get('/api/v1/admin/support/tickets?status=IN_PROGRESS&type=REFUND')
      .set(as(support));
    expect(byStatus.body.data.map((t: { id: string }) => t.id)).toEqual([
      second.id,
    ]);
    const byUser = await request(app)
      .get(`/api/v1/admin/support/tickets?userId=${owner.id}`)
      .set(as(support));
    expect(byUser.body.data).toHaveLength(1);
  });

  it('assigns an open ticket to the caller and tells the user once', async () => {
    const ticket = await openTicket(owner.id);
    const url = `/api/v1/admin/support/tickets/${ticket.id}/assign`;
    const res = await request(app).post(url).set(as(support));
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      status: 'IN_PROGRESS',
      handledById: support.id,
    });
    // Doing it again as the same person changes nothing and sends nothing.
    expect((await request(app).post(url).set(as(support))).status).toBe(200);
    expect(mocks.enqueueNotification).toHaveBeenCalledTimes(1);
    expect(mocks.enqueueNotification.mock.calls[0]?.[0]).toMatchObject({
      userId: owner.id,
      type: 'SUPPORT_TICKET_UPDATED',
      data: { ticketId: ticket.id, status: 'IN_PROGRESS' },
    });
    // A colleague cannot take it.
    const taken = await request(app).post(url).set(as(finance));
    expect(taken.status).toBe(409);
    expect(taken.body.error.code).toBe('CONFLICT');
  });

  it('lets only one of two people who claim at the same moment win', async () => {
    const ticket = await openTicket(owner.id);
    const url = `/api/v1/admin/support/tickets/${ticket.id}/assign`;
    const [a, b] = await Promise.all([
      request(app).post(url).set(as(support)),
      request(app).post(url).set(as(finance)),
    ]);
    expect([a.status, b.status].sort()).toEqual([200, 409]);
    expect(mocks.enqueueNotification).toHaveBeenCalledTimes(1);
  });

  it('answers 404 for an unknown ticket and 400 for a bad id', async () => {
    const missing = await request(app)
      .post(
        '/api/v1/admin/support/tickets/0199d8f0-0000-7000-8000-000000000000/assign'
      )
      .set(as(support));
    expect(missing.status).toBe(404);
    const bad = await request(app)
      .post('/api/v1/admin/support/tickets/nope/assign')
      .set(as(support));
    expect(bad.status).toBe(400);
  });

  it('resolves with a reason the user can read, an audit row, and a notification that leaves the reason out', async () => {
    const ticket = await openTicket(owner.id);
    const res = await request(app)
      .post(`/api/v1/admin/support/tickets/${ticket.id}/resolve`)
      .set(as(finance))
      .set('X-Forwarded-For', '203.0.113.9')
      .send({ reason: 'Refund of NGN 1,000 sent to your wallet' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      status: 'RESOLVED',
      resolution: 'Refund of NGN 1,000 sent to your wallet',
      handledById: finance.id,
    });

    const audit = await prisma.auditLog.findMany({
      where: { entityId: ticket.id },
    });
    expect(audit).toHaveLength(1);
    expect(audit[0]).toMatchObject({
      actorId: finance.id,
      action: 'support.ticket.resolve',
      entityType: 'SupportTicket',
      reason: 'Refund of NGN 1,000 sent to your wallet',
      before: { status: 'OPEN', handledById: null },
      after: { status: 'RESOLVED', handledById: finance.id },
    });

    const mine = await request(app)
      .get('/api/v1/support/tickets')
      .set(as(owner));
    expect(mine.body.data[0].resolution).toBe(
      'Refund of NGN 1,000 sent to your wallet'
    );
    const sent = mocks.enqueueNotification.mock.calls[0]?.[0] as {
      body: string;
      title: string;
      data: unknown;
    };
    expect(sent.data).toEqual({ ticketId: ticket.id, status: 'RESOLVED' });
    expect(`${sent.title} ${sent.body}`).not.toContain('NGN 1,000');
  });

  it('can reject a ticket, and defaults to resolved', async () => {
    const ticket = await openTicket(owner.id);
    const res = await request(app)
      .post(`/api/v1/admin/support/tickets/${ticket.id}/resolve`)
      .set(as(support))
      .send({ outcome: 'REJECTED', reason: 'Outside the refund window' });
    expect(res.body.data.status).toBe('REJECTED');
  });

  it('needs a reason, and writes nothing without one', async () => {
    const ticket = await openTicket(owner.id);
    const url = `/api/v1/admin/support/tickets/${ticket.id}/resolve`;
    for (const body of [{}, { reason: '  ' }, { reason: 'ok' }]) {
      const res = await request(app).post(url).set(as(support)).send(body);
      expect(res.status).toBe(400);
    }
    expect(await prisma.auditLog.count()).toBe(0);
    expect(
      (
        await prisma.supportTicket.findUniqueOrThrow({
          where: { id: ticket.id },
        })
      ).status
    ).toBe('OPEN');
  });

  it('treats a closed ticket as final', async () => {
    const ticket = await openTicket(owner.id);
    const url = `/api/v1/admin/support/tickets/${ticket.id}/resolve`;
    await request(app)
      .post(url)
      .set(as(support))
      .send({ reason: 'Done and dusted' });
    const again = await request(app)
      .post(url)
      .set(as(finance))
      .send({ outcome: 'REJECTED', reason: 'Changed my mind' });
    expect(again.status).toBe(409);
    expect(
      (
        await prisma.supportTicket.findUniqueOrThrow({
          where: { id: ticket.id },
        })
      ).resolution
    ).toBe('Done and dusted');
    expect(await prisma.auditLog.count()).toBe(1);
    const claim = await request(app)
      .post(`/api/v1/admin/support/tickets/${ticket.id}/assign`)
      .set(as(finance));
    expect(claim.status).toBe(409);
  });

  it('still closes the ticket when the notification cannot be queued', async () => {
    mocks.enqueueNotification.mockRejectedValue(new Error('redis down'));
    const ticket = await openTicket(owner.id);
    const res = await request(app)
      .post(`/api/v1/admin/support/tickets/${ticket.id}/resolve`)
      .set(as(support))
      .send({ reason: 'All sorted for you' });
    expect(res.status).toBe(200);
  });
});
