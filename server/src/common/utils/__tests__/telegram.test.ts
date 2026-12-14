import { beforeEach, describe, expect, it, vi } from 'vitest';

const { post, set, env } = vi.hoisted(() => {
  const env: Record<string, string | undefined> = {
    NODE_ENV: 'test',
    TELEGRAM_BOT_TOKEN: 'bot-token',
    TELEGRAM_CHAT_ID: '42',
  };
  return { post: vi.fn(), set: vi.fn(), env };
});
vi.mock('axios', () => ({ default: { post } }));
vi.mock('../../../config/redis', () => ({ redis: { set } }));
vi.mock('../../../config/env', () => ({ env }));

import { alertOps } from '../telegram';

beforeEach(() => {
  post.mockReset().mockResolvedValue({});
  set.mockReset().mockResolvedValue('OK');
  env.TELEGRAM_BOT_TOKEN = 'bot-token';
});

describe('alertOps', () => {
  it('posts an escaped HTML message to the bot API', async () => {
    await alertOps('Webhook <failed>', ['id: a&b']);
    const [url, body] = post.mock.calls[0] as [
      string,
      { chat_id: string; text: string; parse_mode: string },
    ];
    expect(url).toBe('https://api.telegram.org/botbot-token/sendMessage');
    expect(body.parse_mode).toBe('HTML');
    expect(body.text).toContain('Webhook &lt;failed&gt;');
    expect(body.text).toContain('a&amp;b');
  });

  it('sends a deduplicated alert only once per window', async () => {
    set.mockResolvedValueOnce('OK').mockResolvedValueOnce(null);
    await alertOps('t', [], 'same');
    await alertOps('t', [], 'same');
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('does not call Telegram without credentials, and never throws', async () => {
    env.TELEGRAM_BOT_TOKEN = undefined;
    await expect(alertOps('t', [])).resolves.toBeUndefined();
    expect(post).not.toHaveBeenCalled();
    env.TELEGRAM_BOT_TOKEN = 'bot-token';
    post.mockRejectedValue(new Error('network down'));
    await expect(alertOps('t', [])).resolves.toBeUndefined();
  });
});
