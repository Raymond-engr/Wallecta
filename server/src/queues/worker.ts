import { UnrecoverableError, Worker, type Job } from 'bullmq';
import { AppError } from '../common/errors';
import { logger } from '../config/logger';
import { trackConnection } from './queue';

export type JobHandler = (job: Job) => Promise<unknown>;

const workers = new Map<
  string,
  { worker: Worker; handlers: Map<string, JobHandler> }
>();

/**
 * One worker per queue per process. Several modules may serve the same queue
 * (`maintenance` has jobs from `users` and from the platform), so a second call
 * for a queue adds its handlers to the running worker and returns it.
 */
export function createWorker(
  queue: string,
  handlers: Record<string, JobHandler>,
  opts: { concurrency?: number } = {}
): Worker {
  let entry = workers.get(queue);
  if (!entry) {
    const registry = new Map<string, JobHandler>();
    const worker = new Worker(
      queue,
      async (job) => {
        const handler = registry.get(job.name);
        // Retrying cannot create a handler, so do not burn the attempts.
        if (!handler)
          throw new UnrecoverableError(
            `No handler for job "${job.name}" on queue "${queue}"`
          );
        return handler(job);
      },
      { connection: trackConnection(), concurrency: opts.concurrency ?? 5 }
    );
    worker.on('failed', (job, error) => {
      logger.error('Job failed', {
        queue,
        job: job?.name,
        jobId: job?.id,
        attempt: job?.attemptsMade,
        message: error.message,
      });
    });
    worker.on('error', (error) =>
      logger.error('Worker error', { queue, message: error.message })
    );
    entry = { worker, handlers: registry };
    workers.set(queue, entry);
  }
  for (const [name, handler] of Object.entries(handlers)) {
    const existing = entry.handlers.get(name);
    if (existing && existing !== handler) {
      throw new AppError(
        'INTERNAL_ERROR',
        `Job "${name}" on queue "${queue}" already has a different handler`
      );
    }
    entry.handlers.set(name, handler);
  }
  return entry.worker;
}

/** Waits for running jobs to finish, then closes every worker. */
export async function closeWorkers(): Promise<void> {
  await Promise.all([...workers.values()].map(({ worker }) => worker.close()));
  workers.clear();
}
