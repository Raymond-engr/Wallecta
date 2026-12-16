import { createHash, randomUUID } from 'node:crypto';
import { UnrecoverableError, type Job, type Worker } from 'bullmq';
import { AppError, isAppError } from '../../common/errors';
import { logger } from '../../config/logger';
import { prisma } from '../../config/prisma';
import { redis } from '../../config/redis';
import { getEmailProvider, getPushProvider } from '../../providers';
import {
  JOBS,
  QUEUES,
  createWorker,
  type NotificationChannel,
} from '../../queues';
import { emitToUser } from '../../sockets';
import { getUserContact, type UserContact } from '../users';
import { resolveChannels } from './notifications.catalog';
import { renderNotificationEmail } from './notifications.email';
import {
  notificationJobSchema,
  type NotificationJobInput,
} from './notifications.schema';
import {
  deactivatePushToken,
  toPublicNotification,
} from './notifications.service';

/** How long the record of finished channels is kept. Longer than the job's whole retry window. */
const DONE_TTL_SECONDS = 24 * 60 * 60;

type Delivery = {
  input: NotificationJobInput;
  /** The id of the in-app row. The same job always gives the same id, so a retry cannot add a second row. */
  id: string;
  channels: NotificationChannel[];
};

/** A review account must never reach a real vendor (D-03). The flag is added to `UserContact` by the users module. */
type Contact = UserContact & { isReviewSandbox?: boolean };

/** A UUID derived from the job, so the row is created once however many times the job runs. */
function deliveryId(job: Job): string {
  // The timestamp keeps a job id that Redis reuses after a flush from matching an old row.
  const hex = createHash('sha256')
    .update(`notification:${job.id ?? randomUUID()}:${job.timestamp}`)
    .digest('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-7${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

const doneKey = (id: string) => `notification:done:${id}`;

const codeOf = (error: unknown): string => {
  if (isAppError(error)) return error.code;
  const code =
    typeof error === 'object' && error !== null
      ? (error as { code?: unknown }).code
      : undefined;
  return typeof code === 'string' ? code : 'unknown';
};

/** Retrying cannot fix these: the user is gone, or the vendor refused the request itself. */
function isPermanent(error: unknown): boolean {
  const code = codeOf(error);
  return (
    code === 'P2003' || code === 'NOT_FOUND' || code === 'PROVIDER_REJECTED'
  );
}

async function deliverInApp({ input, id }: Delivery): Promise<void> {
  const row = await prisma.notification.upsert({
    where: { id },
    create: {
      id,
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body,
      ...(input.data && { data: input.data }),
    },
    update: {},
  });
  // The row is the truth; the live event only saves the app a refresh. Clients dedupe by id.
  emitToUser(input.userId, 'notification:new', toPublicNotification(row));
}

async function deliverPush(
  { input, id, channels }: Delivery,
  sandbox: boolean
): Promise<void> {
  // Web tokens are not Expo tokens, and there is no web push service yet.
  const tokens = await prisma.pushToken.findMany({
    where: {
      userId: input.userId,
      isActive: true,
      platform: { in: ['IOS', 'ANDROID'] },
    },
    orderBy: { lastSeenAt: 'desc' },
    select: { token: true },
  });
  // A user with no device is not an error: there is just nobody to push to.
  if (tokens.length === 0) return;

  const results = await getPushProvider({ sandbox }).send(
    tokens.map(({ token }) => ({
      to: token,
      title: input.title,
      body: input.body,
      data: {
        ...input.data,
        type: input.type,
        ...(channels.includes('in_app') && { notificationId: id }),
      },
    }))
  );
  const dead = results.filter(
    (r) => r.status === 'error' && r.error === 'DeviceNotRegistered'
  );
  await Promise.all(dead.map((r) => deactivatePushToken(r.to)));
  const reached = results.some((r) => r.status === 'ok');
  // Every device refused for a reason that may pass (rate limit, unknown): try the channel again.
  if (!reached && dead.length < results.length) {
    throw new AppError('PROVIDER_UNAVAILABLE', 'No device accepted the push');
  }
}

async function deliverEmail(
  { input }: Delivery,
  contact: Contact
): Promise<void> {
  if (!contact.email) return;
  const email = renderNotificationEmail({
    type: input.type,
    firstName: contact.firstName,
    title: input.title,
    body: input.body,
    data: input.data,
  });
  await getEmailProvider({ sandbox: contact.isReviewSandbox === true }).send({
    to: contact.email,
    ...email,
  });
}

/**
 * Processes `notifications:send`. Channels are in-app (the `Notification` row plus the live
 * `notification:new` event), push and email. Each channel is tried on its own: one that fails
 * is logged and the job is retried by BullMQ, and a channel that already finished is skipped on the
 * retry, so a failing mail server never sends the push twice. A channel with nobody to reach (no
 * device, no email) finishes quietly. Only error codes are logged: a vendor error can carry an address.
 */
export async function processNotification(job: Job): Promise<void> {
  const parsed = notificationJobSchema.safeParse(job.data);
  // A bad payload will never become valid, so do not burn the retries.
  if (!parsed.success)
    throw new UnrecoverableError('The notification job payload is not valid');
  const input = parsed.data;
  const delivery: Delivery = {
    input,
    id: deliveryId(job),
    channels: resolveChannels(input.type, input.channels),
  };

  const key = doneKey(delivery.id);
  const done = new Set(await redis.smembers(key));
  const pending = delivery.channels.filter((channel) => !done.has(channel));
  const failed: NotificationChannel[] = [];

  const finish = async (channel: NotificationChannel) => {
    await redis.sadd(key, channel);
    await redis.expire(key, DONE_TTL_SECONDS);
  };
  const attempt = async (
    channel: NotificationChannel,
    work: () => Promise<void>
  ) => {
    try {
      await work();
    } catch (error) {
      logger.warn('Notification channel failed', {
        channel,
        type: input.type,
        code: codeOf(error),
        willRetry: !isPermanent(error),
      });
      if (!isPermanent(error)) {
        failed.push(channel);
        return;
      }
    }
    await finish(channel);
  };

  // In-app first: the push carries the row's id.
  if (pending.includes('in_app'))
    await attempt('in_app', () => deliverInApp(delivery));

  const contactChannels = pending.filter((c) => c === 'push' || c === 'email');
  if (contactChannels.length > 0) {
    let contact: Contact | undefined;
    try {
      contact = await getUserContact(input.userId);
    } catch (error) {
      logger.warn('Notification contact lookup failed', {
        type: input.type,
        code: codeOf(error),
        willRetry: !isPermanent(error),
      });
      // A user the users module no longer has cannot be reached: finish these channels.
      if (isPermanent(error))
        for (const channel of contactChannels) await finish(channel);
      else failed.push(...contactChannels);
    }
    if (contact) {
      const reachable = contact;
      if (contactChannels.includes('push'))
        await attempt('push', () =>
          deliverPush(delivery, reachable.isReviewSandbox === true)
        );
      if (contactChannels.includes('email'))
        await attempt('email', () => deliverEmail(delivery, reachable));
    }
  }

  if (failed.length > 0)
    throw new Error(`Notification channels failed: ${failed.join(', ')}`);
}

export function startNotificationWorkers(): Worker[] {
  return [
    createWorker(QUEUES.notifications, {
      [JOBS.notifications.send]: processNotification,
    }),
  ];
}
