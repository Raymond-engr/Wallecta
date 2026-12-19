import type { Request, Response } from 'express';
import { AppError } from '../../common/errors';
import { getValidated } from '../../common/middleware';
import { sendSuccess } from '../../common/utils/response';
import {
  createBeneficiary,
  deleteBeneficiary,
  listBeneficiaries,
  updateBeneficiary,
} from './users.beneficiaries.service';
import {
  beneficiaryParams,
  createBeneficiarySchemas,
  listBeneficiariesSchemas,
  lookupSchemas,
  pushTokenSchemas,
  removePushTokenSchemas,
  updateBeneficiarySchemas,
  updateProfileSchemas,
} from './users.schema';
import {
  getProfile,
  lookupUser,
  removePushToken,
  savePushToken,
  updateProfile,
} from './users.service';

export async function getMeController(req: Request, res: Response) {
  sendSuccess(res, { message: 'OK', data: await getProfile(req.auth!.userId) });
}

export async function updateMeController(req: Request, res: Response) {
  const { body } = getValidated(req, updateProfileSchemas);
  const rawOtp = req.header('x-otp-code');
  if (rawOtp !== undefined && !/^\d{6}$/.test(rawOtp))
    throw new AppError('OTP_INVALID', 'Enter the 6-digit code');
  const profile = await updateProfile(req.auth!.userId, body, rawOtp);
  sendSuccess(res, { message: 'Profile updated', data: profile });
}

export async function lookupController(req: Request, res: Response) {
  const { query } = getValidated(req, lookupSchemas);
  const result = await lookupUser(req.auth!, query.query);
  sendSuccess(res, { message: 'OK', data: result });
}

export async function pushTokenController(req: Request, res: Response) {
  const { body } = getValidated(req, pushTokenSchemas);
  await savePushToken(req.auth!.userId, body.token, body.platform);
  sendSuccess(res, { message: 'Push token saved' });
}

/** Called before sign-out, so a phone that signs out stops getting this person's pushes. */
export async function removePushTokenController(req: Request, res: Response) {
  const { body } = getValidated(req, removePushTokenSchemas);
  await removePushToken(body.token);
  sendSuccess(res, { message: 'Push token removed' });
}

export async function listBeneficiariesController(req: Request, res: Response) {
  const { query } = getValidated(req, listBeneficiariesSchemas);
  const { items, meta } = await listBeneficiaries(req.auth!.userId, query);
  sendSuccess(res, { message: 'OK', data: items, meta });
}

export async function createBeneficiaryController(req: Request, res: Response) {
  const { body } = getValidated(req, createBeneficiarySchemas);
  const created = await createBeneficiary(req.auth!.userId, body);
  sendSuccess(res, {
    status: 201,
    message: 'Beneficiary saved',
    data: created,
  });
}

export async function updateBeneficiaryController(req: Request, res: Response) {
  const { params, body } = getValidated(req, updateBeneficiarySchemas);
  const updated = await updateBeneficiary(req.auth!.userId, params.id, body);
  sendSuccess(res, { message: 'Beneficiary updated', data: updated });
}

export async function deleteBeneficiaryController(req: Request, res: Response) {
  const { params } = getValidated(req, beneficiaryParams);
  await deleteBeneficiary(req.auth!.userId, params.id);
  sendSuccess(res, { message: 'Beneficiary removed' });
}
