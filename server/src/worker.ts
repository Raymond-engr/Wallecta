import { onShutdown } from './common/utils/shutdown';
import { logger } from './config/logger';
import { disconnectPrisma } from './config/prisma';
import { disconnectRedis } from './config/redis';
import { modules } from './modules';
import { closeQueues } from './queues';
import {
  schedulePlatformJobs,
  startPlatformWorkers,
} from './queues/platform.jobs';

async function main(): Promise<void> {
  const workers = [
    ...startPlatformWorkers(),
    ...modules.flatMap((module) => module.startWorkers?.() ?? []),
  ];
  await schedulePlatformJobs();
  logger.info('Worker started', {
    queues: [...new Set(workers.map((worker) => worker.name))],
  });

  onShutdown('worker', async () => {
    await closeQueues(); // waits for running jobs to finish
    await disconnectPrisma();
    await disconnectRedis();
  });
}

main().catch((error: unknown) => {
  logger.error('Worker failed to start', {
    message: error instanceof Error ? error.message : 'unknown',
  });
  process.exit(1);
});
