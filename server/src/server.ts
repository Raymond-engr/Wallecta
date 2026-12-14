import { createServer } from 'node:http';
import { createApp } from './app';
import { onShutdown } from './common/utils/shutdown';
import { env } from './config/env';
import { logger } from './config/logger';
import { disconnectPrisma } from './config/prisma';
import { disconnectRedis } from './config/redis';
import { closeQueues } from './queues';
import { closeSockets, initSockets } from './sockets';

async function main(): Promise<void> {
  const httpServer = createServer(createApp());
  // Longer than nginx's keep-alive, so the proxy never reuses a connection this side just closed.
  httpServer.keepAliveTimeout = 65_000;
  httpServer.headersTimeout = 66_000;
  initSockets(httpServer);

  await new Promise<void>((resolve) => httpServer.listen(env.PORT, resolve));
  logger.info('API listening', { port: env.PORT, mode: env.PROVIDERS_MODE });

  onShutdown('api', async () => {
    httpServer.closeIdleConnections();
    await closeSockets(); // also stops the HTTP server from taking new connections
    await closeQueues();
    await disconnectPrisma();
    await disconnectRedis();
  });
}

main().catch((error: unknown) => {
  logger.error('API failed to start', {
    message: error instanceof Error ? error.message : 'unknown',
  });
  process.exit(1);
});
