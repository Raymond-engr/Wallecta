import type { Response } from 'express';

export type PageMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

type SuccessInput = {
  message: string;
  data?: unknown;
  meta?: PageMeta;
  status?: number;
};

/**
 * The single way to answer a request successfully. `meta` is for lists only.
 * A Decimal must be turned into a string with toMoneyString before it goes in `data`.
 */
export function sendSuccess(res: Response, input: SuccessInput): void {
  const body: Record<string, unknown> = {
    success: true,
    message: input.message,
    data: input.data ?? {},
  };
  if (input.meta) body.meta = input.meta;
  res.status(input.status ?? 200).json(body);
}
