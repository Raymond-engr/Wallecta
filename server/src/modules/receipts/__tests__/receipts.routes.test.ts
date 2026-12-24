import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeEach, expect, it } from 'vitest';
import { createApp } from '../../../app';
import { disconnectPrisma, prisma } from '../../../config/prisma';
import { disconnectRedis } from '../../../config/redis';
import type { User } from '../../../generated/prisma/client';
import {
  createUser,
  deleteUsers,
  truncateAll,
  signIn,
} from '../../../../tests/helpers/factories';
import { describeIntegration } from '../../../../tests/helpers/infra';
import {
  clearReceiptSources,
  registerReceiptSource,
} from '../receipts.sources';

const app = createApp();
let ada: User;
let bayo: User;
let adaToken: string;
const auth = () => ({ Authorization: `Bearer ${adaToken}` });

const makeTransaction = (userId: string) =>
  prisma.transaction.create({
    data: {
      userId,
      reference: `WLT-20261216-${randomUUID().slice(0, 6).toUpperCase()}`,
      direction: 'DEBIT',
      category: 'BILLS',
      status: 'SUCCESS',
      amountNgn: '2500.00',
      feeNgn: '0.00',
      costNgn: '2400.00',
      settledAt: new Date(),
    },
  });

beforeEach(async () => {
  clearReceiptSources();
  // Truncate (not deleteMany): ledger_entries are append-only and block DELETE on transactions.
  await truncateAll();
  [ada, bayo] = await Promise.all([createUser(), createUser()]);
  adaToken = (await signIn(ada)).token;
});

afterAll(async () => {
  await deleteUsers([ada.id, bayo.id]);
  await disconnectPrisma();
  await disconnectRedis();
});

beforeEach(async () => {
  clearReceiptSources();
  await prisma.transaction.deleteMany({});
});

describeIntegration('GET /api/v1/receipts/:reference', () => {
  it('needs a signed-in user', async () => {
    const res = await request(app).get('/api/v1/receipts/WLT-20261216-ABC234');
    expect(res.status).toBe(401);
  });

  it("returns the owner's receipt in the envelope, with decrypted secrets", async () => {
    registerReceiptSource('BILLS', () =>
      Promise.resolve({
        details: [{ label: 'Meter number', value: '0123456789' }],
        secrets: [{ label: 'Token', value: '1234-5678-9012-3456' }],
      })
    );
    const tx = await makeTransaction(ada.id);
    const res = await request(app)
      .get(`/api/v1/receipts/${tx.reference}`)
      .set(auth());
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toMatchObject({
      reference: tx.reference,
      label: 'Bill payment',
      amount: '2500.00',
      total: '2500.00',
      secrets: [{ label: 'Token', value: '1234-5678-9012-3456' }],
    });
    expect(JSON.stringify(res.body)).not.toContain('2400.00');
  });

  it("answers 404 for someone else's receipt and 400 for a malformed reference", async () => {
    const theirs = await makeTransaction(bayo.id);
    const foreign = await request(app)
      .get(`/api/v1/receipts/${theirs.reference}`)
      .set(auth());
    expect(foreign.status).toBe(404);
    expect(foreign.body.error.code).toBe('NOT_FOUND');
    const bad = await request(app)
      .get('/api/v1/receipts/not%20a%20reference!')
      .set(auth());
    expect(bad.status).toBe(400);
  });
});

describeIntegration('GET /api/v1/receipts/:reference/pdf', () => {
  it("downloads the owner's receipt as a PDF that is never cached or shared on", async () => {
    registerReceiptSource('BILLS', () =>
      Promise.resolve({
        secrets: [{ label: 'Token', value: 'TOP-SECRET-TOKEN' }],
      })
    );
    const tx = await makeTransaction(ada.id);
    const res = await request(app)
      .get(`/api/v1/receipts/${tx.reference}/pdf`)
      .set(auth())
      .buffer(true)
      .parse((response, done) => {
        const chunks: Buffer[] = [];
        response.on('data', (chunk: Buffer) => chunks.push(chunk));
        response.on('end', () => done(null, Buffer.concat(chunks)));
      });
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toBe('application/pdf');
    expect(res.headers['content-disposition']).toBe(
      `attachment; filename="wallecta-receipt-${tx.reference}.pdf"`
    );
    expect(res.headers['cache-control']).toBe('private, no-store');
    const body = res.body as Buffer;
    expect(body.subarray(0, 5).toString()).toBe('%PDF-');
    expect(Number(res.headers['content-length'])).toBe(body.length);
    expect(body.toString('latin1')).not.toContain('TOP-SECRET-TOKEN');
  });

  it("is a 404 JSON error for someone else's receipt, and needs a signed-in user", async () => {
    const theirs = await makeTransaction(bayo.id);
    const foreign = await request(app)
      .get(`/api/v1/receipts/${theirs.reference}/pdf`)
      .set(auth());
    expect(foreign.status).toBe(404);
    expect(foreign.body.error.code).toBe('NOT_FOUND');
    const anon = await request(app).get(
      `/api/v1/receipts/${theirs.reference}/pdf`
    );
    expect(anon.status).toBe(401);
  });
});
