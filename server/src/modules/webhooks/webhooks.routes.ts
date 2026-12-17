import { Router } from 'express';
import { AppError } from '../../common/errors';
import { sendSuccess } from '../../common/utils/response';
import type { WebhookProvider } from '../../generated/prisma/client';
import { ingestWebhook } from './webhooks.service';

const PROVIDERS = new Map<string, WebhookProvider>([
  ['paystack', 'PAYSTACK'],
  ['vtung', 'VTUNG'],
  ['fleexa', 'FLEEXA'],
  ['tiqwa', 'TIQWA'],
  ['maplerad', 'MAPLERAD'],
  ['yellowcard', 'YELLOWCARD'],
]);

/**
 * `POST /api/webhooks/:provider`. app.ts mounts this behind `express.raw()` and BEFORE
 * `express.json()`, with no rate limit: vendors send bursts from a few addresses.
 */
export const webhookIngressRouter = Router();

webhookIngressRouter.post('/:provider', async (req, res) => {
  const provider = PROVIDERS.get(req.params.provider);
  if (!provider) throw new AppError('NOT_FOUND', 'Unknown webhook provider');
  if (!Buffer.isBuffer(req.body) || req.body.length === 0)
    throw new AppError('VALIDATION_ERROR', 'The webhook body is empty');
  const { duplicate } = await ingestWebhook(provider, req.body, req.headers);
  sendSuccess(res, {
    message: duplicate ? 'Already received' : 'Received',
    data: { duplicate },
  });
});
