import type { Router } from 'express';
import type { Worker } from 'bullmq';
import type {
  WebhookEvent,
  WebhookProvider,
} from '../../generated/prisma/client';

/** What a module gives the platform (CONTRACTS section 7). Only `modules/index.ts` lists modules. */
export type AppModule = {
  name: string;
  /** Mounted under /api/v1. */
  routes?: { path: string; router: Router }[];
  /** Mounted under /api/v1/admin, behind requireAuth and a staff role. Narrow it per route with requireRole. */
  adminRoutes?: { path: string; router: Router }[];
  /** Vendor events this module handles. Must be idempotent: an event can be delivered more than once. */
  webhooks?: {
    provider: WebhookProvider;
    handle: (event: WebhookEvent) => Promise<'handled' | 'ignored'>;
  }[];
  /** Called by worker.ts only. */
  startWorkers?: () => Worker[];
};
