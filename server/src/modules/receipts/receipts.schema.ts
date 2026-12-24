import { z } from 'zod';

export const receiptParamsSchema = {
  // References look like WLT-20261216-ABC234. The pattern also keeps the value safe in a header.
  params: z.object({
    reference: z
      .string()
      .trim()
      .min(6)
      .max(64)
      .regex(/^[A-Za-z0-9-]+$/),
  }),
};
