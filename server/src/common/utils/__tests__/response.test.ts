import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { Prisma } from '../../../generated/prisma/client';
import { toMoneyString } from '../money';
import { sendSuccess } from '../response';

const app = express();
app.get('/one', (_req, res) => {
  sendSuccess(res, {
    message: 'Done',
    data: { balance: toMoneyString(new Prisma.Decimal('1500')) },
  });
});
app.get('/made', (_req, res) => {
  sendSuccess(res, { message: 'Created', status: 201 });
});
app.get('/list', (_req, res) => {
  sendSuccess(res, {
    message: 'Listed',
    data: [],
    meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
  });
});

describe('sendSuccess', () => {
  it('wraps data in the envelope with money as a string', async () => {
    const res = await request(app).get('/one');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      message: 'Done',
      data: { balance: '1500.00' },
    });
  });

  it('defaults data to an empty object, takes a status, and omits meta', async () => {
    const res = await request(app).get('/made');
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ success: true, message: 'Created', data: {} });
  });

  it('includes meta on lists', async () => {
    const res = await request(app).get('/list');
    expect((res.body as { meta: unknown }).meta).toEqual({
      page: 1,
      limit: 20,
      total: 0,
      totalPages: 0,
    });
  });
});
