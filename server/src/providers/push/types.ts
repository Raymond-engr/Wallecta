export type PushMessage = {
  to: string;
  title: string;
  body: string;
  data?: Record<string, string | number | boolean | null>;
};

export type PushResult = {
  to: string;
  status: 'ok' | 'error';
  /** `DeviceNotRegistered` means the token is dead: the notifications module should deactivate it. */
  error?: 'DeviceNotRegistered' | 'MessageRateExceeded' | 'Unknown';
};

export type PushProvider = {
  /** One result per message, in order. Does not throw for a bad token; throws PROVIDER_UNAVAILABLE if the service is down. */
  send(messages: PushMessage[]): Promise<PushResult[]>;
};
