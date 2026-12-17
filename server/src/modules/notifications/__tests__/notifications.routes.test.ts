import request from 'supertest';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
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

let ada: User;
let bayo: User;
let adaToken: string;
const app = createApp();
const auth = () => ({ Authorization: `Bearer ${adaToken}` });

beforeAll(async () => {
  [ada, bayo] = await Promise.all([createUser(), createUser()]);
  adaToken = (await signIn(ada)).token;
});

afterAll(async () => {
  await deleteUsers([ada.id, bayo.id]);
  await disconnectPrisma();
  await disconnectRedis();
});

beforeEach(async () => {
  await prisma.notification.deleteMany({});
});

async function seed(userId: string, titles: string[]) {
  for (const [i, title] of titles.entries())
    await prisma.notification.create({
      data: {
        userId,
        type: 'TEST',
        title,
        body: 'b',
        data: { reference: 'WLT-1' },
        createdAt: new Date(Date.now() - (titles.length - i) * 1000),
      },
    });
}

describeIntegration('GET /api/v1/notifications', () => {
  it('needs a signed-in user', async () => {
    const res = await request(app).get('/api/v1/notifications');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it("lists the caller's notifications, newest first, with paging meta", async () => {
    await seed(ada.id, ['a', 'b', 'c']);
    await seed(bayo.id, ['not mine']);
    const res = await request(app)
      .get('/api/v1/notifications?page=1&limit=2')
      .set(auth());
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.map((n: { title: string }) => n.title)).toEqual([
      'c',
      'b',
    ]);
    expect(res.body.meta).toEqual({
      page: 1,
      limit: 2,
      total: 3,
      totalPages: 2,
    });
    expect(res.body.data[0]).toEqual({
      id: expect.any(String),
      type: 'TEST',
      title: 'c',
      body: 'b',
      data: { reference: 'WLT-1' },
      readAt: null,
      createdAt: expect.any(String),
    });
  });

  it('filters to unread and caps the page size at 100', async () => {
    await seed(ada.id, ['a', 'b']);
    await prisma.notification.updateMany({
      where: { userId: ada.id, title: 'a' },
      data: { readAt: new Date() },
    });
    const unread = await request(app)
      .get('/api/v1/notifications?unread=true')
      .set(auth());
    expect(unread.body.data.map((n: { title: string }) => n.title)).toEqual([
      'b',
    ]);
    const big = await request(app)
      .get('/api/v1/notifications?limit=5000')
      .set(auth());
    expect(big.body.meta.limit).toBe(100);
  });

  it('rejects a malformed query', async () => {
    const res = await request(app)
      .get('/api/v1/notifications?page=0&unread=maybe')
      .set(auth());
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describeIntegration('POST /api/v1/notifications/:id/read', () => {
  it("marks the caller's own notification read", async () => {
    await seed(ada.id, ['a']);
    const row = await prisma.notification.findFirstOrThrow();
    const res = await request(app)
      .post(`/api/v1/notifications/${row.id}/read`)
      .set(auth());
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(row.id);
    expect(res.body.data.readAt).toEqual(expect.any(String));
  });

  it("answers 404 for someone else's notification and leaves it unread", async () => {
    await seed(bayo.id, ['theirs']);
    const row = await prisma.notification.findFirstOrThrow();
    const res = await request(app)
      .post(`/api/v1/notifications/${row.id}/read`)
      .set(auth());
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
    expect(
      (await prisma.notification.findUniqueOrThrow({ where: { id: row.id } }))
        .readAt
    ).toBeNull();
  });

  it('rejects an id that is not a UUID, and an unauthenticated call', async () => {
    const bad = await request(app)
      .post('/api/v1/notifications/not-a-uuid/read')
      .set(auth());
    expect(bad.status).toBe(400);
    const anon = await request(app).post(
      '/api/v1/notifications/0199d8f0-0000-7000-8000-000000000000/read'
    );
    expect(anon.status).toBe(401);
  });
});
