import axios, { AxiosError, type AxiosInstance } from 'axios';
import { describe, expect, it, vi } from 'vitest';
import { createExpoPushProvider, isExpoPushToken } from '../push';

const GOOD = 'ExponentPushToken[abcDEF123_-xyz]';
const GOOD_2 = 'ExpoPushToken[zzz999]';
const message = (to: string) => ({ to, title: 'Hi', body: 'There' });

function clientReturning(
  reply: (body: unknown) => { data: unknown } | Promise<{ data: unknown }>
) {
  const post = vi.fn((_url: string, body: unknown) =>
    Promise.resolve(reply(body))
  );
  return { post, client: { post } as unknown as AxiosInstance };
}

function httpError(status: number, data: unknown = {}): AxiosError {
  const config = { headers: new axios.AxiosHeaders() };
  return new AxiosError('failed', String(status), config, null, {
    status,
    statusText: 'x',
    headers: {},
    config,
    data,
  });
}

describe('Expo push adapter', () => {
  it('recognises Expo token formats', () => {
    expect(isExpoPushToken(GOOD)).toBe(true);
    expect(isExpoPushToken(GOOD_2)).toBe(true);
    expect(isExpoPushToken('fcm-device-token')).toBe(false);
    expect(isExpoPushToken('ExponentPushToken[]')).toBe(false);
    expect(isExpoPushToken('ExponentPushToken[a b]')).toBe(false);
  });

  it('posts an array to /push/send and maps tickets in order', async () => {
    const { post, client } = clientReturning(() => ({
      data: {
        data: [
          { status: 'ok', id: 'r1' },
          {
            status: 'error',
            message: 'gone',
            details: { error: 'DeviceNotRegistered' },
          },
          { status: 'error', details: { error: 'MessageRateExceeded' } },
          { status: 'error', details: { error: 'SomethingNew' } },
        ],
      },
    }));
    const results = await createExpoPushProvider(client).send([
      message(GOOD),
      message(GOOD_2),
      message('ExponentPushToken[three]'),
      message('ExponentPushToken[four]'),
    ]);
    expect(results.map((r) => r.status)).toEqual([
      'ok',
      'error',
      'error',
      'error',
    ]);
    expect(results.map((r) => r.error)).toEqual([
      undefined,
      'DeviceNotRegistered',
      'MessageRateExceeded',
      'Unknown',
    ]);
    expect(post).toHaveBeenCalledTimes(1);
    const [url, body] = post.mock.calls[0] as [string, { to: string }[]];
    expect(url).toBe('/push/send');
    expect(body.map((m) => m.to)).toEqual([
      GOOD,
      GOOD_2,
      'ExponentPushToken[three]',
      'ExponentPushToken[four]',
    ]);
  });

  it('does not send a token that is not in Expo format, and answers it as dead', async () => {
    const { post, client } = clientReturning(() => ({
      data: { data: [{ status: 'ok', id: 'r1' }] },
    }));
    const results = await createExpoPushProvider(client).send([
      message('not-a-token'),
      message(GOOD),
    ]);
    expect(results).toEqual([
      { to: 'not-a-token', status: 'error', error: 'DeviceNotRegistered' },
      { to: GOOD, status: 'ok' },
    ]);
    expect((post.mock.calls[0]?.[1] as unknown[]).length).toBe(1);
  });

  it('makes no request when nothing is sendable', async () => {
    const { post, client } = clientReturning(() => ({ data: {} }));
    await createExpoPushProvider(client).send([message('nope')]);
    expect(post).not.toHaveBeenCalled();
  });

  it('splits more than 100 messages into requests of at most 100', async () => {
    const { post, client } = clientReturning((body) => ({
      data: {
        data: (body as unknown[]).map(() => ({ status: 'ok', id: 'x' })),
      },
    }));
    const many = Array.from({ length: 230 }, (_, i) =>
      message(`ExponentPushToken[t${i}]`)
    );
    const results = await createExpoPushProvider(client).send(many);
    expect(results).toHaveLength(230);
    expect(results.every((r) => r.status === 'ok')).toBe(true);
    expect(post.mock.calls.map((c) => (c[1] as unknown[]).length)).toEqual([
      100, 100, 30,
    ]);
  });

  it.each([429, 500, 503])(
    'turns HTTP %s into PROVIDER_UNAVAILABLE so the job retries',
    async (status) => {
      const post = vi.fn(() => Promise.reject(httpError(status)));
      const provider = createExpoPushProvider({
        post,
      } as unknown as AxiosInstance);
      await expect(provider.send([message(GOOD)])).rejects.toMatchObject({
        code: 'PROVIDER_UNAVAILABLE',
      });
    }
  );

  it('turns a dropped connection into PROVIDER_UNAVAILABLE', async () => {
    const post = vi.fn(() => Promise.reject(new Error('ECONNRESET')));
    const provider = createExpoPushProvider({
      post,
    } as unknown as AxiosInstance);
    await expect(provider.send([message(GOOD)])).rejects.toMatchObject({
      code: 'PROVIDER_UNAVAILABLE',
    });
  });

  it.each([400, 401, 403])(
    'turns HTTP %s into PROVIDER_REJECTED: repeating it cannot help',
    async (status) => {
      const post = vi.fn(() =>
        Promise.reject(
          httpError(status, {
            errors: [{ code: 'UNAUTHORIZED', message: 'x' }],
          })
        )
      );
      const provider = createExpoPushProvider({
        post,
      } as unknown as AxiosInstance);
      await expect(provider.send([message(GOOD)])).rejects.toMatchObject({
        code: 'PROVIDER_REJECTED',
      });
    }
  );

  it('treats an answer that does not line up with the messages as unavailable', async () => {
    const { client } = clientReturning(() => ({
      data: { data: [{ status: 'ok' }, { status: 'ok' }] },
    }));
    await expect(
      createExpoPushProvider(client).send([message(GOOD)])
    ).rejects.toMatchObject({ code: 'PROVIDER_UNAVAILABLE' });
    const { client: noData } = clientReturning(() => ({ data: {} }));
    await expect(
      createExpoPushProvider(noData).send([message(GOOD)])
    ).rejects.toMatchObject({ code: 'PROVIDER_UNAVAILABLE' });
  });

  it('sends the title, body and data and asks for a sound', async () => {
    const { post, client } = clientReturning(() => ({
      data: { data: [{ status: 'ok', id: 'r' }] },
    }));
    await createExpoPushProvider(client).send([
      { to: GOOD, title: 'T', body: 'B', data: { reference: 'WLT-1' } },
    ]);
    expect((post.mock.calls[0]?.[1] as unknown[])[0]).toEqual({
      to: GOOD,
      title: 'T',
      body: 'B',
      data: { reference: 'WLT-1' },
      sound: 'default',
      priority: 'high',
    });
  });
});
