import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { AxiosInstance } from 'axios';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { logger } from '../../config/logger';
import { createVendorClient, toOutcomeFromError } from '../http';

let server: Server;
let client: AxiosInstance;

beforeAll(async () => {
  server = createServer((req, res) => {
    const reply = (status: number, body: unknown) => {
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(body));
    };
    switch (req.url) {
      case '/ok':
        return reply(200, { status: 'delivered' });
      case '/unknown-meter':
        return reply(422, { message: 'Meter number not found' });
      case '/bad-key':
        return reply(401, { error: 'Invalid API key' });
      case '/not-found':
        return reply(404, 'plain text body');
      case '/server-error':
        return reply(500, { message: 'database down' });
      case '/bad-gateway':
        return reply(502, {});
      case '/rate-limited':
        return reply(429, { message: 'slow down' });
      case '/conflict':
        return reply(409, { message: 'reference already used' });
      case '/timeout':
        return; // never answers
      case '/reset':
        return req.socket.destroy();
      default:
        return reply(404, {});
    }
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  client = createVendorClient({
    name: 'testvendor',
    baseURL: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    headers: { Authorization: 'Bearer super-secret-key' },
    timeoutMs: 300,
  });
});

afterAll(async () => {
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
});

async function outcomeOf(path: string) {
  try {
    await client.post(path, { amount: 100 });
  } catch (error) {
    return toOutcomeFromError(error);
  }
  return 'no error';
}

describe('toOutcomeFromError', () => {
  it('an explicit vendor rejection is failed, with the vendor reason', async () => {
    expect(await outcomeOf('/unknown-meter')).toEqual({
      status: 'failed',
      reason: 'Meter number not found',
    });
    expect(await outcomeOf('/bad-key')).toEqual({
      status: 'failed',
      reason: 'Invalid API key',
    });
    expect(await outcomeOf('/not-found')).toEqual({
      status: 'failed',
      reason: 'plain text body',
    });
  });

  it.each([
    '/timeout',
    '/reset',
    '/server-error',
    '/bad-gateway',
    '/rate-limited',
    '/conflict',
  ])(
    '%s is pending, never failed: the vendor may have done the work',
    async (path) => {
      expect(await outcomeOf(path)).toEqual({ status: 'pending' });
    }
  );

  it('anything that is not an HTTP error is pending too', () => {
    expect(toOutcomeFromError(new Error('bug in the adapter'))).toEqual({
      status: 'pending',
    });
    expect(toOutcomeFromError('weird')).toEqual({ status: 'pending' });
    expect(toOutcomeFromError(undefined)).toEqual({ status: 'pending' });
  });

  it('keeps the vendor reason short and free of control characters', () => {
    const outcome = toOutcomeFromError({
      isAxiosError: true,
      response: {
        status: 422,
        data: { message: `bad\nreason ${'x'.repeat(500)}` },
      },
    });
    expect(outcome.status).toBe('failed');
    const reason = (outcome as { reason: string }).reason;
    expect(reason).not.toContain('\n');
    expect(reason.length).toBeLessThanOrEqual(200);
  });
});

describe('createVendorClient', () => {
  it('returns the response of a good call', async () => {
    const res = await client.post('/ok');
    expect(res.data).toEqual({ status: 'delivered' });
  });

  it('times out instead of waiting forever', async () => {
    const started = Date.now();
    await outcomeOf('/timeout');
    expect(Date.now() - started).toBeLessThan(2000);
  });

  it('logs vendor, method, path and status, and never the credentials', async () => {
    const info = vi.spyOn(logger, 'info');
    const warn = vi.spyOn(logger, 'warn');
    await client.post('/ok');
    await outcomeOf('/unknown-meter');
    const logged = JSON.stringify([...info.mock.calls, ...warn.mock.calls]);
    expect(logged).toContain('testvendor');
    expect(logged).toContain('/unknown-meter');
    expect(logged).not.toContain('super-secret-key');
    expect(logged).not.toContain('amount');
    info.mockRestore();
    warn.mockRestore();
  });
});
