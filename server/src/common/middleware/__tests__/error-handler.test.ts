import type { Request, Response } from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { buildTestApp } from '../../../../tests/helpers/app';
import { Prisma } from '../../../generated/prisma/client';
import { AppError } from '../../errors';
import { errorHandler } from '..';

const prismaError = (code: string) =>
  new Prisma.PrismaClientKnownRequestError('boom with secret detail', {
    code,
    clientVersion: '7',
  });

const app = buildTestApp((a) => {
  a.get('/app-error', () => {
    throw new AppError('INSUFFICIENT_FUNDS', 'Need more', [
      { field: 'amount', message: 'Required 5,000.00' },
    ]);
  });
  a.get('/pin', () => {
    throw new AppError('INVALID_PIN', undefined, undefined, {
      remainingAttempts: 3,
    });
  });
  a.get('/zod', () => {
    z.object({ email: z.email() }).parse({ email: 'nope' });
  });
  a.get('/async-throw', async () => {
    await Promise.resolve();
    throw new AppError('FORBIDDEN');
  });
  a.get('/p2002', () => {
    throw prismaError('P2002');
  });
  a.get('/p2025', () => {
    throw prismaError('P2025');
  });
  a.get('/p2003', () => {
    throw prismaError('P2003');
  });
  a.get('/unknown', () => {
    throw new Error('connection string postgres://user:password@host leaked');
  });
  a.post('/json', (_req, res) => {
    res.json({ fine: true });
  });
});

describe('errorHandler', () => {
  it('maps an AppError to the envelope with its status, details and data', async () => {
    const res = await request(app).get('/app-error');
    expect(res.status).toBe(402);
    expect(res.body).toEqual({
      success: false,
      message: 'Need more',
      error: {
        code: 'INSUFFICIENT_FUNDS',
        details: [{ field: 'amount', message: 'Required 5,000.00' }],
      },
    });
    expect((await request(app).get('/pin')).body).toMatchObject({
      error: { code: 'INVALID_PIN', data: { remainingAttempts: 3 } },
    });
  });

  it('reaches the handler from an async route (Express 5, no asyncHandler)', async () => {
    expect((await request(app).get('/async-throw')).status).toBe(403);
  });

  it('maps a ZodError to VALIDATION_ERROR with field details', async () => {
    const res = await request(app).get('/zod');
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      error: { code: 'VALIDATION_ERROR', details: [{ field: 'email' }] },
    });
  });

  it('maps Prisma P2002 to CONFLICT and P2025 to NOT_FOUND without leaking detail', async () => {
    const conflict = await request(app).get('/p2002');
    expect(conflict.status).toBe(409);
    expect(JSON.stringify(conflict.body)).not.toContain('secret detail');
    expect(conflict.body).toMatchObject({ error: { code: 'CONFLICT' } });
    expect((await request(app).get('/p2025')).body).toMatchObject({
      error: { code: 'NOT_FOUND' },
    });
  });

  it('maps body parser errors to VALIDATION_ERROR', async () => {
    const malformed = await request(app)
      .post('/json')
      .set('Content-Type', 'application/json')
      .send('{"a":');
    expect(malformed.status).toBe(400);
    expect(malformed.body).toMatchObject({
      message: 'The request body is not valid JSON',
      error: { code: 'VALIDATION_ERROR' },
    });
    const tooLarge = await request(app)
      .post('/json')
      .send({ blob: 'x'.repeat(20_000) });
    expect(tooLarge.status).toBe(400);
    expect(tooLarge.body).toMatchObject({
      message: 'The request body is too large',
    });
  });

  it('turns everything else into INTERNAL_ERROR with no internal detail', async () => {
    for (const path of ['/unknown', '/p2003']) {
      const res = await request(app).get(path);
      expect(res.status).toBe(500);
      expect(res.body).toEqual({
        success: false,
        message: 'Something went wrong',
        error: { code: 'INTERNAL_ERROR' },
      });
    }
  });

  it('answers an unknown route with the envelope and NOT_FOUND', async () => {
    const res = await request(app).get('/nope');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      success: false,
      message: 'Route not found',
      error: { code: 'NOT_FOUND' },
    });
  });

  it('returns the request id header, keeping a safe incoming one', async () => {
    const generated = await request(app).get('/nope');
    expect(generated.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
    const kept = await request(app)
      .get('/nope')
      .set('X-Request-Id', 'client-req-12345');
    expect(kept.headers['x-request-id']).toBe('client-req-12345');
    const unsafe = await request(app)
      .get('/nope')
      .set('X-Request-Id', 'bad id with spaces');
    expect(unsafe.headers['x-request-id']).not.toBe('bad id with spaces');
  });
});

describe('errorHandler when the response has started', () => {
  it('hands over to Express instead of writing a second response', () => {
    const next = vi.fn();
    const error = new Error('after headers');
    errorHandler(error, {} as Request, { headersSent: true } as Response, next);
    expect(next).toHaveBeenCalledWith(error);
  });
});
