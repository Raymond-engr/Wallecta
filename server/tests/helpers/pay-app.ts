import request from 'supertest';
import { AppError } from '../../src/common/errors';
import { idempotent, requireAuth } from '../../src/common/middleware';
import { sendSuccess } from '../../src/common/utils/response';
import { buildTestApp } from './app';
import { createUser, signIn } from './factories';

/** How many times the handler behind `idempotent()` has really run. Tests reset it. */
export const pay = { runs: 0 };

/**
 * A money-like route behind `idempotent()`. The body steers it: `delayMs` (every run) or
 * `slowFirstMs` (the first run only) wait, `fail` is `funds` (402), `crash` (500) or
 * `crash-once` (500 on the first run only).
 */
export const payApp = buildTestApp((a) => {
  a.post('/pay', requireAuth, idempotent(), async (req, res) => {
    pay.runs += 1;
    const run = pay.runs;
    const input = req.body as {
      amount?: string;
      delayMs?: number;
      slowFirstMs?: number;
      fail?: string;
    };
    if (input.delayMs)
      await new Promise((resolve) => setTimeout(resolve, input.delayMs));
    // Only the first run is slow, so a takeover can finish before the original does.
    if (input.slowFirstMs && run === 1)
      await new Promise((resolve) => setTimeout(resolve, input.slowFirstMs));
    if (input.fail === 'funds') throw new AppError('INSUFFICIENT_FUNDS');
    if (input.fail === 'crash') throw new Error('database exploded');
    if (input.fail === 'crash-once' && run === 1)
      throw new Error('database exploded');
    sendSuccess(res, {
      message: 'Paid',
      status: 201,
      data: {
        run,
        secret: 'CARD-CODE-1234',
        amount: input.amount ?? '0.00',
      },
    });
  });
});

export async function signedInUser(userIds: string[]) {
  const user = await createUser();
  userIds.push(user.id);
  return { user, token: (await signIn(user)).token };
}

export const sendPay = (
  token: string,
  key: string | undefined,
  payload: object = { amount: '100.00' },
  query = ''
) => {
  const req = request(payApp)
    .post(`/pay${query}`)
    .set('Authorization', `Bearer ${token}`);
  return (key ? req.set('Idempotency-Key', key) : req).send(payload);
};

export const errorCode = (res: { body: unknown }) =>
  (res.body as { error: { code: string } }).error.code;
