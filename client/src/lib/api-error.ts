import type { ApiFailure } from "@/types/api/common";

export interface NormalisedError {
  status: number | "FETCH_ERROR" | "TIMEOUT_ERROR" | "PARSING_ERROR" | "UNKNOWN";
  code: string | null;
  message: string;
  fields: Record<string, string>;
  remainingAttempts?: number;
}

export function normaliseApiError(
  err: unknown,
  fallback = "Something went wrong. Please try again.",
): NormalisedError {
  const e = err as {
    status?: unknown;
    data?: Partial<ApiFailure> & { remainingAttempts?: number };
  };

  if (e?.status === "FETCH_ERROR") {
    return base("FETCH_ERROR", "Can't reach Wallecta. Check your connection.");
  }
  if (e?.status === "TIMEOUT_ERROR") {
    return base("TIMEOUT_ERROR", "The request timed out. Please try again.");
  }
  if (e?.status === "PARSING_ERROR") {
    return base("PARSING_ERROR", fallback);
  }

  const body = e?.data;
  const fields: Record<string, string> = {};
  body?.error?.details?.forEach((d) => {
    if (d.field) fields[d.field] = d.message;
  });

  return {
    status: typeof e?.status === "number" ? e.status : "UNKNOWN",
    code: body?.error?.code ?? null,
    message: body?.message ?? fallback,
    fields,
    remainingAttempts: body?.remainingAttempts,
  };

  function base(status: NormalisedError["status"], message: string): NormalisedError {
    return { status, code: null, message, fields: {} };
  }
}

export const apiErrorMessage = (err: unknown, fallback?: string) =>
  normaliseApiError(err, fallback).message;

export const hasApiCode = (err: unknown, code: string) =>
  normaliseApiError(err).code === code;
