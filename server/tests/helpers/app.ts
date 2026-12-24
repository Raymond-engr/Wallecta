import express, { type Express } from 'express';
import { errorHandler, notFound, requestId } from '../../src/common/middleware';

/** A small app wired like the real one (request id, JSON body, not found, error handler) for middleware tests. */
export function buildTestApp(routes: (app: Express) => void): Express {
  const app = express();
  app.set('trust proxy', 1);
  app.use(requestId);
  app.use(express.json({ limit: '10kb' }));
  routes(app);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
