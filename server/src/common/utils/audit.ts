import type { Prisma } from '../../generated/prisma/client';
import type { Tx } from '../../config/prisma';
import { AppError } from '../errors';

export type AuditInput = {
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  reason: string;
  before?: Prisma.InputJsonValue;
  after?: Prisma.InputJsonValue;
  ip?: string;
};

/**
 * Admin changes to money, rates, users or settings call this inside the same
 * transaction as the change, so a change cannot exist without its audit row.
 */
export async function writeAudit(tx: Tx, input: AuditInput): Promise<void> {
  const reason = input.reason.trim();
  if (!reason)
    throw new AppError('VALIDATION_ERROR', 'A reason is required', [
      { field: 'reason', message: 'Say why' },
    ]);
  await tx.auditLog.create({
    data: {
      actorId: input.actorId,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      reason,
      ...(input.before !== undefined && { before: input.before }),
      ...(input.after !== undefined && { after: input.after }),
      ...(input.ip !== undefined && { ip: input.ip }),
    },
  });
}
