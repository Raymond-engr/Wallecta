import { z } from 'zod';
import { paginationSchema } from '../../common/utils/pagination';

const dataValue = z.union([z.string(), z.number(), z.boolean(), z.null()]);

/** What the `send` job carries (`NotificationInput` in queues). Checked again here: a job is untrusted input. */
export const notificationJobSchema = z.object({
  userId: z.uuid(),
  type: z.string().trim().min(1).max(64),
  title: z.string().trim().min(1).max(120),
  body: z.string().trim().min(1).max(500),
  data: z.record(z.string(), dataValue).optional(),
  channels: z.array(z.enum(['in_app', 'push', 'email'])).optional(),
});
export type NotificationJobInput = z.infer<typeof notificationJobSchema>;

export const listNotificationsSchema = {
  query: paginationSchema.extend({
    unread: z
      .enum(['true', 'false'])
      .optional()
      .transform((value) => value === 'true'),
  }),
};

export const markReadSchema = {
  params: z.object({ id: z.uuid() }),
};
