import type { Request, Response } from 'express';
import { getValidated } from '../../common/middleware';
import { sendSuccess } from '../../common/utils/response';
import {
  confirmDeletion,
  deleteAccount,
  requestDeletionLink,
} from './users.account.service';
import {
  deleteAccountSchemas,
  deletionConfirmSchemas,
  deletionRequestSchemas,
} from './users.schema';

// A review account answers exactly like a real one (200, same words) so a store reviewer sees the flow work.
const DELETED = 'Your account was deleted';

export async function deleteAccountController(req: Request, res: Response) {
  getValidated(req, deleteAccountSchemas);
  await deleteAccount(req.auth!.userId);
  sendSuccess(res, { message: DELETED });
}

export async function deletionRequestController(req: Request, res: Response) {
  const { body } = getValidated(req, deletionRequestSchemas);
  await requestDeletionLink(body.email);
  sendSuccess(res, {
    message: 'If an account uses that email, we sent a link to it',
  });
}

export async function deletionConfirmController(req: Request, res: Response) {
  const { body } = getValidated(req, deletionConfirmSchemas);
  await confirmDeletion(body.token, body.password);
  sendSuccess(res, { message: DELETED });
}
