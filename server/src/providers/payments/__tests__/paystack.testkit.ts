import { AxiosError, type AxiosInstance } from 'axios';
import { vi } from 'vitest';

export function httpError(status: number, message: string): AxiosError {
  const error = new AxiosError(message);
  error.response = {
    status,
    data: { status: false, message },
    statusText: '',
    headers: {},
    config: {} as never,
  };
  return error;
}

export function client(handlers: {
  get?: (url: string, config?: unknown) => unknown;
  post?: (url: string, body?: unknown) => unknown;
}) {
  const get = vi.fn((url: string, config?: unknown) =>
    Promise.resolve().then(() => handlers.get?.(url, config))
  );
  const post = vi.fn((url: string, body?: unknown) =>
    Promise.resolve().then(() => handlers.post?.(url, body))
  );
  return { get, post, instance: { get, post } as unknown as AxiosInstance };
}

export const ok = (data: unknown, meta?: unknown) => ({
  data: { status: true, data, meta },
});
export const REF = 'WLT-20261215-ABC234';
