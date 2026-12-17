import compression from 'compression';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { Router, type Express } from 'express';
import helmet from 'helmet';
import { AppError } from './common/errors';
import {
  errorHandler,
  notFound,
  rateLimit,
  requestId,
  requestLogger,
  requireAuth,
  requireRole,
} from './common/middleware';
import type { AppModule } from './common/types/app-module';
import { corsOptions, helmetOptions } from './common/utils/security-config';
import { sendSuccess } from './common/utils/response';
import { prisma } from './config/prisma';
import { redis } from './config/redis';
import { modules as registeredModules } from './modules';
import { webhookIngressRouter } from './modules/webhooks';

const HEALTH_TIMEOUT_MS = 2000;

async function check(
  name: string,
  probe: () => Promise<unknown>
): Promise<string | null> {
  try {
    await Promise.race([
      probe(),
      new Promise((_, reject) =>
        setTimeout(
          () => reject(new Error('timeout')),
          HEALTH_TIMEOUT_MS
        ).unref()
      ),
    ]);
    return null;
  } catch {
    return name;
  }
}

/**
 * Builds the Express app. It does not listen. The order matters: request id and logs, security
 * headers, CORS, /health (no auth, no limit), webhooks on a raw body BEFORE the JSON parser, the
 * JSON parser, then the modules under /api/v1, then 404 and the error handler.
 * `options.modules` is for tests.
 */
export function createApp(options: { modules?: AppModule[] } = {}): Express {
  const modules = options.modules ?? registeredModules;
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1); // nginx in front: req.ip is the client, not the proxy

  app.use(requestId);
  app.use(requestLogger);
  app.use(helmet(helmetOptions));
  app.use(cors(corsOptions));
  app.use(compression());
  app.use(cookieParser());
  app.use((_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.get('/health', async (_req, res) => {
    const down = (
      await Promise.all([
        check('database', () => prisma.$queryRaw`SELECT 1`),
        check('redis', () => redis.ping()),
      ])
    ).filter((name): name is string => name !== null);
    if (down.length > 0) {
      throw new AppError(
        'INTERNAL_ERROR',
        'The service is unhealthy',
        down.map((field) => ({ field, message: 'down' }))
      );
    }
    sendSuccess(res, {
      message: 'OK',
      data: { status: 'ok', uptimeSeconds: Math.round(process.uptime()) },
    });
  });

  // Vendors send bursts from a few addresses: no rate limit here, and the raw bytes are needed to verify signatures.
  app.use(
    '/api/webhooks',
    express.raw({ type: () => true, limit: '128kb' }),
    webhookIngressRouter
  );

  app.use(express.json({ limit: '256kb' }));

  const v1 = Router();
  v1.use(rateLimit({ name: 'global', limit: 600, windowSec: 60, by: 'ip' }));
  for (const module of modules) {
    for (const route of module.routes ?? []) v1.use(route.path, route.router);
    for (const route of module.adminRoutes ?? []) {
      // Any staff role gets in here; each route narrows it with requireRole.
      v1.use(
        `/admin${route.path === '/' ? '' : route.path}`,
        requireAuth,
        requireRole('SUPER_ADMIN', 'FINANCE_OPS', 'KYC_SUPPORT'),
        route.router
      );
    }
  }
  app.use('/api/v1', v1);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
