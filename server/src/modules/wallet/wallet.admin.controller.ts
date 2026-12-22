import type { Request, Response } from 'express';
import { AppError } from '../../common/errors';
import { getValidated } from '../../common/middleware';
import { writeAudit } from '../../common/utils/audit';
import { getIdempotencyKey } from '../../common/utils/idempotency';
import { pageArgs, pageMeta } from '../../common/utils/pagination';
import { sendSuccess } from '../../common/utils/response';
import { prisma } from '../../config/prisma';
import type { Prisma } from '../../generated/prisma/client';
import { notifyWalletChange } from './wallet.events';
import { approveWithdrawal, rejectWithdrawal } from './wallet.payout';
import { presentTransaction } from './wallet.presenter';
import { refundTransaction } from './wallet.refund';
import * as schemas from './wallet.schema';
import { creditNow, debitNow } from './wallet.service';
import { settleTransaction } from './wallet.settlement';
import { requeryTransaction } from './wallet.sweeper';

const actor = (req: Request) => {
  if (!req.auth) throw new AppError('UNAUTHORIZED');
  return req.auth.userId;
};
const view = (row: Parameters<typeof presentTransaction>[0]) =>
  presentTransaction(row, { admin: true });

async function mustFind(id: string) {
  const row = await prisma.transaction.findUnique({ where: { id } });
  if (!row) throw new AppError('NOT_FOUND', 'Transaction not found');
  return row;
}

export async function listAll(req: Request, res: Response) {
  const { query } = getValidated(req, { query: schemas.adminListQuery });
  const where: Prisma.TransactionWhereInput = {
    ...(query.category && { category: query.category }),
    ...(query.status && { status: query.status }),
    ...(query.needsReview !== undefined && { needsReview: query.needsReview }),
    ...(query.userId && { userId: query.userId }),
    ...(query.reference && { reference: query.reference }),
  };
  const [rows, total] = await Promise.all([
    prisma.transaction.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      ...pageArgs(query),
    }),
    prisma.transaction.count({ where }),
  ]);
  sendSuccess(res, {
    message: 'Transactions',
    data: rows.map(view),
    meta: pageMeta(query, total),
  });
}

export async function getOne(req: Request, res: Response) {
  const { params } = getValidated(req, { params: schemas.idParams });
  sendSuccess(res, {
    message: 'Transaction',
    data: view(await mustFind(params.id)),
  });
}

/** Asks the vendor again right now, even for a row flagged for review. */
export async function retry(req: Request, res: Response) {
  const { params, body } = getValidated(req, {
    params: schemas.idParams,
    body: schemas.adminReasonBody,
  });
  const row = await mustFind(params.id);
  if (row.status !== 'PENDING' && row.status !== 'PROCESSING')
    throw new AppError(
      'CONFLICT',
      'Only an open transaction can be asked again'
    );
  await prisma.$transaction((db) =>
    writeAudit(db, {
      actorId: actor(req),
      action: 'wallet.retry',
      entityType: 'Transaction',
      entityId: row.id,
      reason: body.reason,
      before: { status: row.status },
    })
  );
  await requeryTransaction(row, new Date(), { byStaff: true });
  sendSuccess(res, {
    message: 'Asked again',
    data: view(await mustFind(row.id)),
  });
}

/**
 * Gives the user their money back. A successful debit becomes REFUNDED. A transaction that never got
 * a final answer is closed as FAILED and its hold released, a decision only a person should make
 * after checking with the vendor.
 */
export async function refund(req: Request, res: Response) {
  const { params, body } = getValidated(req, {
    params: schemas.idParams,
    body: schemas.adminReasonBody,
  });
  const row = await mustFind(params.id);
  const actorId = actor(req);
  if (row.status === 'SUCCESS' || row.status === 'REFUNDED') {
    const done = await refundTransaction(row.id, {
      reason: body.reason,
      actorId,
    });
    sendSuccess(res, { message: 'Refunded', data: view(done) });
    return;
  }
  if (row.direction !== 'DEBIT')
    throw new AppError(
      'CONFLICT',
      'There is no money to give back on this transaction'
    );
  const done = await settleTransaction(
    row.id,
    { status: 'failed', reason: `Closed by staff: ${body.reason}` },
    {
      // Only from the state staff looked at: it may have been sent to the vendor since.
      from: [row.status],
      onReleased: (db) =>
        writeAudit(db, {
          actorId,
          action: 'wallet.release',
          entityType: 'Transaction',
          entityId: row.id,
          reason: body.reason,
          before: { status: row.status },
          after: { status: 'FAILED' },
        }),
    }
  );
  if (done.status !== 'FAILED')
    throw new AppError(
      'CONFLICT',
      'This transaction changed. Look at it again'
    );
  sendSuccess(res, { message: 'Released', data: view(done) });
}

export async function adjust(req: Request, res: Response) {
  const { body } = getValidated(req, { body: schemas.adjustmentBody });
  const actorId = actor(req);
  const input = {
    userId: body.userId,
    category: 'ADJUSTMENT' as const,
    amount: body.amount,
    idempotencyKey: getIdempotencyKey(req),
    metadata: { reason: body.reason, actorId },
  };
  const row = await prisma.$transaction(async (db) => {
    const made =
      body.direction === 'CREDIT'
        ? await creditNow({ ...input, bucket: body.bucket }, db)
        : await debitNow(input, db, [body.bucket]);
    await writeAudit(db, {
      actorId,
      action: `wallet.adjust.${body.direction.toLowerCase()}`,
      entityType: 'Transaction',
      entityId: made.id,
      reason: body.reason,
      after: {
        userId: body.userId,
        bucket: body.bucket,
        amount: body.amount.toFixed(2),
      },
    });
    return made;
  });
  await notifyWalletChange([{ userId: row.userId, transactionId: row.id }]);
  sendSuccess(res, {
    status: 201,
    message: 'Adjustment made',
    data: view(row),
  });
}

export async function approve(req: Request, res: Response) {
  const { params } = getValidated(req, { params: schemas.idParams });
  sendSuccess(res, {
    message: 'Withdrawal approved',
    data: view(await approveWithdrawal(params.id, actor(req))),
  });
}

export async function reject(req: Request, res: Response) {
  const { params, body } = getValidated(req, {
    params: schemas.idParams,
    body: schemas.adminReasonBody,
  });
  sendSuccess(res, {
    message: 'Withdrawal rejected',
    data: view(await rejectWithdrawal(params.id, actor(req), body.reason)),
  });
}
