import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, type Prisma } from '../generated/prisma/client';
import { env } from './env';
import { logger } from './logger';

/** The client inside `prisma.$transaction(async (tx) => ...)`. */
export type Tx = Prisma.TransactionClient;

const log = [
  { emit: 'event', level: 'warn' },
  { emit: 'event', level: 'error' },
  { emit: 'event', level: 'query' },
] as const satisfies Prisma.LogDefinition[];

export const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: env.DATABASE_URL }),
  log,
});

prisma.$on('warn', (event) =>
  logger.warn('Prisma warning', { message: event.message })
);
prisma.$on('error', (event) =>
  logger.error('Prisma error', { message: event.message })
);

// The SQL text carries only $1, $2 placeholders. `event.params` holds the
// values (emails, amounts, tokens), so it is never read.
if (env.LOG_LEVEL === 'debug' || env.LOG_LEVEL === 'silly') {
  prisma.$on('query', (event) =>
    logger.debug('Prisma query', {
      sql: event.query,
      durationMs: event.duration,
    })
  );
}

export async function disconnectPrisma(): Promise<void> {
  await prisma.$disconnect();
}
