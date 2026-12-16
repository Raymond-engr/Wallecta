import type { Request, Response } from 'express';
import { sendSuccess } from '../../common/utils/response';
import { getPublicConfig } from './config.service';

/** `GET /api/v1/config`: public, and the same for everyone, so any cache may keep it for a minute. */
export async function getConfig(_req: Request, res: Response): Promise<void> {
  const data = await getPublicConfig();
  // app.ts sets `no-store` on every API response; this one route is the exception.
  res.set('Cache-Control', 'public, max-age=60');
  sendSuccess(res, { message: 'Platform configuration', data });
}
