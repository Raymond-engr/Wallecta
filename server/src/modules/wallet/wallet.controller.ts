import type { Request, Response } from 'express';
import { z } from 'zod';
import { AppError } from '../../common/errors';
import { getValidated } from '../../common/middleware';
import { isAllowedOrigin } from '../../common/utils/origins';
import { getIdempotencyKey } from '../../common/utils/idempotency';
import { toMoneyString } from '../../common/utils/money';
import { issueOtp, assertOtp } from '../../common/utils/otp';
import { pageMeta } from '../../common/utils/pagination';
import { sendSuccess } from '../../common/utils/response';
import { prisma } from '../../config/prisma';
import type { Transaction } from '../../generated/prisma/client';
import { getEmailProvider } from '../../providers/email';
import { getPaymentsProvider } from '../../providers/payments';
import { renderOtpEmail } from '../../templates';
import { findUserByHandle, getUserContact } from '../users';
import { getDisplayNames } from './wallet.accounts';
import { listBanks } from './wallet.banks';
import { balancesPayload } from './wallet.events';
import { initializeFunding, verifyDeposit } from './wallet.funding';
import { requestBankPayout } from './wallet.payout';
import { transferP2P } from './wallet.p2p';
import { presentTransaction } from './wallet.presenter';
import * as schemas from './wallet.schema';
import {
  getBalances,
  getTransaction,
  listTransactions,
} from './wallet.service';
import { getWithdrawalOtpAbove } from './wallet.settings';
import {
  ensureVirtualAccount,
  getVirtualAccount,
} from './wallet.virtual-account';

const auth = (req: Request) => {
  if (!req.auth) throw new AppError('UNAUTHORIZED');
  return req.auth;
};

const FINAL = ['SUCCESS', 'FAILED', 'REFUNDED'];

async function present(rows: Transaction[]) {
  const names = await getDisplayNames(
    rows.flatMap((r) => (r.counterpartyUserId ? [r.counterpartyUserId] : []))
  );
  return rows.map((row) =>
    presentTransaction(row, {
      counterparty: row.counterpartyUserId
        ? (names.get(row.counterpartyUserId) ?? null)
        : null,
    })
  );
}

const accountView = (a: {
  bankName: string;
  accountNumber: string;
  accountName: string;
}) => ({
  bankName: a.bankName,
  accountNumber: a.accountNumber,
  accountName: a.accountName,
});

export async function getWallet(req: Request, res: Response) {
  const b = await getBalances(auth(req).userId);
  sendSuccess(res, {
    message: 'Wallet',
    data: {
      ...balancesPayload({
        availableBalance: b.available,
        restrictedBalance: b.restricted,
        bonusBalance: b.bonus,
        lockedBalance: b.locked,
      }),
      currency: 'NGN',
      // Money that can be withdrawn or sent, and money that can be spent on purchases.
      withdrawable: toMoneyString(b.available),
      spendable: toMoneyString(b.available.add(b.restricted)),
    },
  });
}

export async function listMyTransactions(req: Request, res: Response) {
  const { query } = getValidated(req, { query: schemas.listTransactionsQuery });
  const { items, total } = await listTransactions(auth(req).userId, query);
  sendSuccess(res, {
    message: 'Transactions',
    data: await present(items),
    meta: pageMeta(query, total),
  });
}

export async function getMyTransaction(req: Request, res: Response) {
  const { params } = getValidated(req, { params: schemas.idParams });
  const row = await getTransaction(auth(req).userId, params.id);
  const [view] = await present([row]);
  sendSuccess(res, { message: 'Transaction', data: view });
}

export async function getBanks(req: Request, res: Response) {
  sendSuccess(res, {
    message: 'Banks',
    data: await listBanks(auth(req).isReviewSandbox),
  });
}

export async function resolveAccount(req: Request, res: Response) {
  const { body } = getValidated(req, { body: schemas.resolveAccountBody });
  const resolved = await getPaymentsProvider({
    sandbox: auth(req).isReviewSandbox,
  }).resolveBankAccount(body);
  sendSuccess(res, {
    message: 'Account found',
    data: {
      accountName: resolved.accountName,
      accountNumber: resolved.accountNumber,
    },
  });
}

export async function initializeFundingHandler(req: Request, res: Response) {
  const { body } = getValidated(req, { body: schemas.fundInitializeBody });
  const { userId } = auth(req);
  if (body.callbackUrl && !isAllowedOrigin(new URL(body.callbackUrl).origin))
    throw new AppError(
      'VALIDATION_ERROR',
      'That callback address is not allowed',
      [{ field: 'callbackUrl', message: 'Not an allowed address' }]
    );
  const contact = await getUserContact(userId);
  const started = await initializeFunding({
    userId,
    email: contact.email,
    amount: body.amount,
    idempotencyKey: getIdempotencyKey(req),
    callbackUrl: body.callbackUrl,
  });
  sendSuccess(res, {
    status: 201,
    message: 'Funding started',
    data: {
      reference: started.transaction.reference,
      authorizationUrl: started.authorizationUrl,
      accessCode: started.accessCode,
      amountNgn: toMoneyString(started.transaction.amountNgn),
      estimatedFeeNgn: toMoneyString(started.estimatedFeeNgn),
    },
  });
}

export async function verifyFundingHandler(req: Request, res: Response) {
  const { query } = getValidated(req, { query: schemas.fundVerifyQuery });
  const deposit = await prisma.transaction.findFirst({
    where: {
      userId: auth(req).userId,
      reference: query.reference,
      category: 'DEPOSIT',
    },
  });
  if (!deposit) throw new AppError('NOT_FOUND', 'Funding request not found');
  const row = await verifyDeposit(deposit);
  const [view] = await present([row]);
  sendSuccess(res, { message: 'Funding status', data: view });
}

export async function getVirtualAccountHandler(req: Request, res: Response) {
  const account = await getVirtualAccount(auth(req).userId);
  if (!account)
    throw new AppError('NOT_FOUND', 'You have no dedicated account yet');
  sendSuccess(res, {
    message: 'Dedicated account',
    data: accountView(account),
  });
}

export async function createVirtualAccountHandler(req: Request, res: Response) {
  const account = await ensureVirtualAccount(auth(req).userId);
  sendSuccess(res, {
    message: 'Dedicated account',
    data: accountView(account),
  });
}

export async function requestWithdrawalOtp(req: Request, res: Response) {
  const { userId, isReviewSandbox } = auth(req);
  const code = await issueOtp(userId, 'WITHDRAWAL');
  const contact = await getUserContact(userId);
  // The OTP email is the only place a code is sent: not a notification, not a job.
  const mail = renderOtpEmail({
    purpose: 'WITHDRAWAL',
    firstName: contact.firstName,
    code,
  });
  await getEmailProvider({ sandbox: isReviewSandbox }).send({
    to: contact.email,
    subject: mail.subject,
    html: mail.html,
    text: mail.text,
  });
  sendSuccess(res, {
    message: 'We sent a code to your email',
    data: { channel: 'email' },
  });
}

export async function withdraw(req: Request, res: Response) {
  const { body } = getValidated(req, { body: schemas.withdrawBody });
  const { userId, isReviewSandbox } = auth(req);
  const key = getIdempotencyKey(req);
  const resolved = await getPaymentsProvider({
    sandbox: isReviewSandbox,
  }).resolveBankAccount({
    bankCode: body.bankCode,
    accountNumber: body.accountNumber,
  });

  // A retry after a server error finds its own transaction and must not need a second code.
  const already = await prisma.transaction.findFirst({
    where: { userId, idempotencyKey: key, category: 'WITHDRAWAL' },
    select: { id: true },
  });
  if (!already && body.amount.gt(await getWithdrawalOtpAbove())) {
    const code = req.header('x-otp-code');
    if (!code)
      throw new AppError(
        'OTP_REQUIRED',
        'Enter the code we emailed you',
        undefined,
        {
          channel: 'email',
        }
      );
    await assertOtp(
      userId,
      'WITHDRAWAL',
      z
        .string()
        .regex(/^\d{6}$/)
        .parse(code)
    );
  }
  const row = await requestBankPayout({
    userId,
    amount: body.amount,
    bank: {
      bankCode: body.bankCode,
      accountNumber: body.accountNumber,
      accountName: resolved.accountName,
    },
    source: 'USER',
    idempotencyKey: key,
  });
  const [view] = await present([row]);
  sendSuccess(res, {
    status: FINAL.includes(row.status) ? 200 : 202,
    message: 'Withdrawal received',
    data: view,
  });
}

export async function sendP2P(req: Request, res: Response) {
  const { body } = getValidated(req, { body: schemas.p2pBody });
  const { userId } = auth(req);
  const handle = await findUserByHandle(body.to);
  if (!handle) throw new AppError('NOT_FOUND', 'Recipient not found');
  const { debit } = await transferP2P({
    fromUserId: userId,
    toUserId: handle.id,
    amount: body.amount,
    note: body.note,
    idempotencyKey: getIdempotencyKey(req),
  });
  sendSuccess(res, {
    message: 'Money sent',
    data: presentTransaction(debit, {
      counterparty: {
        username: handle.username,
        name: `${handle.firstName} ${handle.lastName}`.trim(),
      },
    }),
  });
}
