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

describeIntegration('GET /api/v1/support/tickets', () => {
  it('needs a signed-in user', async () => {
    expect((await request(app).get('/api/v1/support/tickets')).status).toBe(
      401
    );
  });

  it("lists the caller's tickets with paging, status filter and no staff details", async () => {
    const mine = await openTicket(owner.id, 'My first question');
    await openTicket(owner.id, 'My second question');
    await openTicket(other.id, 'Not mine');
    await prisma.supportTicket.update({
      where: { id: mine.id },
      data: {
        status: 'RESOLVED',
        resolution: 'Fixed',
        handledById: support.id,
      },
    });
    const res = await request(app)
      .get('/api/v1/support/tickets?limit=1')
      .set(as(owner));
    expect(res.status).toBe(200);
    expect(res.body.meta).toEqual({
      page: 1,
      limit: 1,
      total: 2,
      totalPages: 2,
    });

    const resolved = await request(app)
      .get('/api/v1/support/tickets?status=RESOLVED')
      .set(as(owner));
    expect(resolved.body.data).toHaveLength(1);
    expect(resolved.body.data[0]).toEqual({
      id: mine.id,
      type: 'OTHER',
      status: 'RESOLVED',
      message: 'My first question',
      resolution: 'Fixed',
      transactionId: null,
      flightBookingId: null,
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
    });
  });

  it('rejects an unknown status', async () => {
    const res = await request(app)
      .get('/api/v1/support/tickets?status=DONE')
      .set(as(owner));
    expect(res.status).toBe(400);
  });
});

describeIntegration('admin ticket routes: who may use them', () => {
  it('turns away a signed-out caller and an ordinary user', async () => {
    expect(
      (await request(app).get('/api/v1/admin/support/tickets')).status
    ).toBe(401);
    const res = await request(app)
      .get('/api/v1/admin/support/tickets')
      .set(as(owner));
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it.each([
    ['KYC_SUPPORT', () => support],
    ['FINANCE_OPS', () => finance],
    ['SUPER_ADMIN', () => admin],
  ])('lets %s in', async (_role, user) => {
    const res = await request(app)
      .get('/api/v1/admin/support/tickets')
      .set(as(user()));
    expect(res.status).toBe(200);
  });

  it('keeps an ordinary user out of assign and resolve too', async () => {
    const ticket = await openTicket(owner.id);
    const assign = await request(app)
      .post(`/api/v1/admin/support/tickets/${ticket.id}/assign`)
      .set(as(owner));
    const resolve = await request(app)
      .post(`/api/v1/admin/support/tickets/${ticket.id}/resolve`)
      .set(as(owner))
      .send({ reason: 'I fixed it myself' });
    expect([assign.status, resolve.status]).toEqual([403, 403]);
    expect(
      (
        await prisma.supportTicket.findUniqueOrThrow({
          where: { id: ticket.id },
        })
      ).status
    ).toBe('OPEN');
  });
});
