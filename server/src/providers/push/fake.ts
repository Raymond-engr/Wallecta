import { FakeControl } from '../fake';
import type { PushMessage, PushProvider, PushResult } from './types';

export class FakePushProvider implements PushProvider {
  readonly control = new FakeControl();
  readonly sent: PushMessage[] = [];

  send: PushProvider['send'] = (messages) =>
    this.control.lookup('send', { count: messages.length }, () => {
      this.sent.push(...messages);
      return messages.map((m): PushResult =>
        m.to.includes('DeadToken')
          ? { to: m.to, status: 'error', error: 'DeviceNotRegistered' }
          : { to: m.to, status: 'ok' }
      );
    });
}

export const fakePush = new FakePushProvider();
