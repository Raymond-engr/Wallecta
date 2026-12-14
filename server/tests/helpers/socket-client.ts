/**
 * A minimal Socket.IO v4 client over the built-in WebSocket, so the tests need no
 * extra dependency. It speaks just enough of the protocol: open, connect with an
 * auth payload, answer pings, and collect events.
 */
export type TestSocket = {
  /** Resolves "connected", or the error message the server refused with. */
  result: Promise<string>;
  events: { event: string; payload: unknown }[];
  waitForEvent(event: string, timeoutMs?: number): Promise<unknown>;
  closed: Promise<void>;
  close(): void;
};

export function connectSocket(
  port: number,
  auth: Record<string, unknown>
): TestSocket {
  const ws = new WebSocket(
    `ws://127.0.0.1:${port}/socket.io/?EIO=4&transport=websocket`
  );
  const events: TestSocket['events'] = [];
  const waiters: { event: string; resolve: (payload: unknown) => void }[] = [];
  let settle: (value: string) => void = () => undefined;
  let finishClosed: () => void = () => undefined;
  const result = new Promise<string>((resolve) => (settle = resolve));
  const closed = new Promise<void>((resolve) => (finishClosed = resolve));

  ws.addEventListener('message', (message) => {
    const text = String(message.data);
    if (text.startsWith('0')) ws.send(`40${JSON.stringify(auth)}`);
    else if (text === '2') ws.send('3');
    else if (text.startsWith('40')) settle('connected');
    else if (text.startsWith('44'))
      settle((JSON.parse(text.slice(2)) as { message: string }).message);
    else if (text.startsWith('42')) {
      const [event, payload] = JSON.parse(text.slice(2)) as [string, unknown];
      events.push({ event, payload });
      waiters
        .filter((w) => w.event === event)
        .forEach((w) => w.resolve(payload));
    }
  });
  ws.addEventListener('close', () => {
    settle('closed');
    finishClosed();
  });

  return {
    result,
    events,
    closed,
    close: () => ws.close(),
    waitForEvent: (event, timeoutMs = 3000) =>
      new Promise((resolve, reject) => {
        const seen = events.find((e) => e.event === event);
        if (seen) return resolve(seen.payload);
        waiters.push({ event, resolve });
        setTimeout(
          () => reject(new Error(`No "${event}" event within ${timeoutMs} ms`)),
          timeoutMs
        );
      }),
  };
}
