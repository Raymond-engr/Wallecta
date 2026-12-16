import axios, { type AxiosInstance } from 'axios';
import { AppError } from '../../common/errors';
import { env } from '../../config/env';
import { logger } from '../../config/logger';
import { createVendorClient } from '../http';
import type { PushMessage, PushProvider, PushResult } from './types';

// Expo Push Service, https://docs.expo.dev/push-notifications/sending-notifications/ (checked 2026-12-15).
// POST {base}/push/send takes one message or an array of at most 100 for one project. The answer is
// `{ data: ticket[] }` in the same order (`{ status: 'ok', id }` or `{ status: 'error', message,
// details: { error } }`), or `{ errors: [{ code, message }] }` with a 4xx or 5xx when the whole request failed.
const EXPO_BASE_URL = 'https://exp.host/--/api/v2';
const MAX_PER_REQUEST = 100;
const TOKEN_FORMAT = /^Expo(?:nent)?PushToken\[[^\]\s]+\]$/;

/** The shape Expo documents for a token. Anything else can never be delivered to. */
export function isExpoPushToken(token: string): boolean {
  return TOKEN_FORMAT.test(token);
}

function defaultClient(): AxiosInstance {
  return createVendorClient({
    name: 'expo-push',
    baseURL: EXPO_BASE_URL,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      // Needed only when "enhanced push security" is on in the Expo dashboard. Never logged.
      ...(env.EXPO_ACCESS_TOKEN && {
        Authorization: `Bearer ${env.EXPO_ACCESS_TOKEN}`,
      }),
    },
    timeoutMs: 10_000,
  });
}

type ExpoTicket = {
  status?: unknown;
  details?: { error?: unknown };
};

function toResult(to: string, ticket: ExpoTicket | undefined): PushResult {
  if (ticket?.status === 'ok') return { to, status: 'ok' };
  const reason = ticket?.details?.error;
  if (reason === 'DeviceNotRegistered' || reason === 'MessageRateExceeded')
    return { to, status: 'error', error: reason };
  return { to, status: 'error', error: 'Unknown' };
}

/** Logs only the vendor's error codes (`UNAUTHORIZED`, `PUSH_TOO_MANY_NOTIFICATIONS`), never a body. */
function requestErrorCodes(data: unknown): string[] {
  const errors = (data as { errors?: unknown } | undefined)?.errors;
  if (!Array.isArray(errors)) return [];
  return errors
    .map((e: unknown) => (e as { code?: unknown } | null)?.code)
    .filter((code): code is string => typeof code === 'string');
}

async function sendChunk(
  client: AxiosInstance,
  chunk: PushMessage[]
): Promise<PushResult[]> {
  let data: unknown;
  try {
    const response = await client.post<unknown>(
      '/push/send',
      chunk.map((m) => ({
        to: m.to,
        title: m.title,
        body: m.body,
        ...(m.data && { data: m.data }),
        sound: 'default',
        priority: 'high',
      }))
    );
    data = response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      const { status } = error.response;
      const codes = requestErrorCodes(error.response.data);
      // 429 and 5xx are Expo (or the network) having a bad moment: try again later. Any other 4xx means
      // the request or our credentials are wrong, and repeating it cannot help.
      if (status === 429 || status >= 500) {
        throw new AppError(
          'PROVIDER_UNAVAILABLE',
          'The push service is unavailable'
        );
      }
      logger.error('Expo rejected the push request', { status, codes });
      throw new AppError('PROVIDER_REJECTED', 'The push request was rejected');
    }
    throw new AppError(
      'PROVIDER_UNAVAILABLE',
      'The push service is unavailable'
    );
  }
  const tickets = (data as { data?: unknown } | undefined)?.data;
  // A reply we cannot line up with the messages is treated as down, so the job tries again.
  if (!Array.isArray(tickets) || tickets.length !== chunk.length) {
    throw new AppError(
      'PROVIDER_UNAVAILABLE',
      'The push service gave an unexpected answer'
    );
  }
  return chunk.map((m, i) => toResult(m.to, tickets[i] as ExpoTicket));
}

/**
 * The Expo adapter. It never touches the database: a result of `DeviceNotRegistered` is for the
 * notifications module to act on (it deactivates the token). A token that is not in Expo's format
 * is answered `DeviceNotRegistered` without a request, because it can never be delivered to.
 *
 * A ticket `ok` only means Expo accepted the message. Expo also reports `DeviceNotRegistered` later,
 * in push receipts (POST /push/getReceipts, 15 minutes after sending; see the continue file).
 */
export function createExpoPushProvider(
  client: AxiosInstance = defaultClient()
): PushProvider {
  return {
    async send(messages: PushMessage[]): Promise<PushResult[]> {
      const results: (PushResult | undefined)[] = [];
      const sendable: { index: number; message: PushMessage }[] = [];
      messages.forEach((message, index) => {
        if (isExpoPushToken(message.to)) sendable.push({ index, message });
        else
          results[index] = {
            to: message.to,
            status: 'error',
            error: 'DeviceNotRegistered',
          };
      });
      for (let start = 0; start < sendable.length; start += MAX_PER_REQUEST) {
        const chunk = sendable.slice(start, start + MAX_PER_REQUEST);
        const chunkResults = await sendChunk(
          client,
          chunk.map((c) => c.message)
        );
        chunk.forEach((c, i) => {
          results[c.index] = chunkResults[i];
        });
      }
      return messages.map(
        (message, index): PushResult =>
          results[index] ?? {
            to: message.to,
            status: 'error',
            error: 'Unknown',
          }
      );
    },
  };
}
