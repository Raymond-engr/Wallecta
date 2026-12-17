import { Router } from 'express';
import { getConfig } from './config.controller';

/** Mounted at /api/v1/config by the admin module. Deliberately no `requireAuth`. */
export const configRouter = Router();

configRouter.get('/', getConfig);
