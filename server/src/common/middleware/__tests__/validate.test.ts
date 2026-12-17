import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { buildTestApp } from '../../../../tests/helpers/app';
import { moneySchema } from '../../utils/money';
import { paginationSchema } from '../../utils/pagination';
import { getValidated, validate } from '..';

const schemas = {
  body: z.object({ amount: moneySchema, note: z.string().max(10).optional() }),
  query: paginationSchema,
  params: z.object({ id: z.uuid() }),
};

const app = buildTestApp((a) => {
  a.post('/things/:id', validate(schemas), (req, res) => {
    const { body, query, params } = getValidated(req, schemas);
    res.json({
      amount: body.amount.toFixed(2),
      page: query.page,
      limit: query.limit,
      id: params.id,
    });
  });
  a.post(
    '/bare',
    validate({ body: z.object({ name: z.string() }) }),
    (_req, res) => {
      res.json({});
    }
  );
  a.get('/unvalidated', (req, res) => {
    getValidated(req, {});
    res.json({});
  });
});

const id = '0194f5a0-7b1c-7a2e-9d3c-5e6f7a8b9c0d';

describe('validate and getValidated', () => {
  it('gives controllers parsed and typed values', async () => {
    const res = await request(app)
      .post(`/things/${id}?page=2&limit=500`)
      .send({ amount: '1500.5' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ amount: '1500.50', page: 2, limit: 100, id });
  });

  it('reports every problem at once, with field paths for forms', async () => {
    const res = await request(app)
      .post('/things/not-a-uuid?page=0')
      .send({ amount: 5, note: 'far too long for this' });
    expect(res.status).toBe(400);
    const body = res.body as {
      error: { code: string; details: { field: string }[] };
    };
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(body.error.details.map((d) => d.field).sort()).toEqual([
      'amount',
      'id',
      'note',
      'page',
    ]);
  });

  it('treats a request with no body as an empty object', async () => {
    const res = await request(app).post('/bare');
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: { details: [{ field: 'name' }] } });
  });

  it('is a server error, not a crash, when validate() was forgotten', async () => {
    const res = await request(app).get('/unvalidated');
    expect(res.status).toBe(500);
    expect(res.body).toMatchObject({ error: { code: 'INTERNAL_ERROR' } });
  });
});
