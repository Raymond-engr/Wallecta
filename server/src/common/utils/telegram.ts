import axios from 'axios';
import { env } from '../../config/env';
import { logger } from '../../config/logger';
import { redis } from '../../config/redis';

const DEDUPE_SECONDS = 5 * 60;
const MAX_LENGTH = 3500;

const escapeHtml = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/**
 * Ops alert to the private Telegram channel. Never throws: an alert that cannot
 * be sent must not break the flow that raised it. With `dedupeKey`, the same key
 * is sent once per 5 minutes. Lines must not contain secrets or personal data.
 */
export async function alertOps(
  title: string,
  lines: string[],
  dedupeKey?: string
): Promise<void> {
  try {
    if (dedupeKey) {
      const first = await redis.set(
        `alert:dedupe:${dedupeKey}`,
        '1',
        'EX',
        DEDUPE_SECONDS,
        'NX'
      );
      if (first === null) return;
    }
    if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) {
      logger.warn('Ops alert (Telegram not configured)', { title, lines });
      return;
    }
    const text =
      `<b>[${env.NODE_ENV}] ${escapeHtml(title)}</b>\n${lines.map(escapeHtml).join('\n')}`.slice(
        0,
        MAX_LENGTH
      );
    await axios.post(
      `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`,
      { chat_id: env.TELEGRAM_CHAT_ID, text, parse_mode: 'HTML' },
      { timeout: 5000 }
    );
  } catch (error) {
    // Log the message only: the axios error object carries the bot token in its URL.
    logger.error('Failed to send ops alert', {
      title,
      reason: error instanceof Error ? error.message : 'unknown',
    });
  }
}
