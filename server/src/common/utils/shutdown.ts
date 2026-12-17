import { logger } from '../../config/logger';

const FORCE_EXIT_MS = 15_000;

/**
 * Closes cleanly on SIGTERM and SIGINT (deploys, restarts) and on a crash. A second signal is
 * ignored, and a close that hangs is cut off after 15 seconds so the process cannot linger.
 */
export function onShutdown(label: string, close: () => Promise<void>): void {
  let closing = false;
  const shutdown = (reason: string, exitCode: number) => {
    if (closing) return;
    closing = true;
    logger.info(`${label} shutting down`, { reason });
    setTimeout(() => {
      logger.error(`${label} did not close in time, forcing exit`);
      process.exit(1);
    }, FORCE_EXIT_MS).unref();
    close()
      .then(() => process.exit(exitCode))
      .catch((error: unknown) => {
        logger.error(`${label} failed to close cleanly`, {
          message: error instanceof Error ? error.message : 'unknown',
        });
        process.exit(1);
      });
  };
  process.on('SIGTERM', () => shutdown('SIGTERM', 0));
  process.on('SIGINT', () => shutdown('SIGINT', 0));
  // After an unknown failure the state is not trustworthy: log it and restart.
  process.on('uncaughtException', (error) => {
    logger.error('Uncaught exception', {
      message: error.message,
      stack: error.stack,
    });
    shutdown('uncaughtException', 1);
  });
  process.on('unhandledRejection', (reason) => {
    logger.error('Unhandled rejection', {
      message: reason instanceof Error ? reason.message : String(reason),
    });
    shutdown('unhandledRejection', 1);
  });
}
