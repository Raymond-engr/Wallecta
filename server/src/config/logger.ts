import { createLogger, format, transports } from 'winston';
import { env } from './env';
import { isSensitiveKey, redact, REDACTED } from './log-redaction';

// Redacts every field of the log record (and everything nested in it) before
// any other format sees it. Symbol keys (winston's level and message slots) stay.
const redactRecord = format((info) => {
  for (const key of Object.keys(info)) {
    info[key] = isSensitiveKey(key) ? REDACTED : redact(info[key]);
  }
  return info;
});

const RESERVED = new Set(['level', 'message', 'timestamp', 'stack']);

const readable = format.combine(
  format.timestamp({ format: 'HH:mm:ss.SSS' }),
  format.colorize(),
  format.printf((info) => {
    const rest: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(info)) {
      if (!RESERVED.has(key)) rest[key] = value;
    }
    const meta = Object.keys(rest).length > 0 ? ` ${JSON.stringify(rest)}` : '';
    const stack = typeof info['stack'] === 'string' ? `\n${info['stack']}` : '';
    return `${String(info['timestamp'])} ${info.level} ${String(info.message)}${meta}${stack}`;
  })
);

const structured = format.combine(format.timestamp(), format.json());

export const logger = createLogger({
  level: env.LOG_LEVEL,
  silent: env.NODE_ENV === 'test',
  format: format.combine(
    format.errors({ stack: true }),
    redactRecord(),
    env.NODE_ENV === 'development' ? readable : structured
  ),
  transports: [new transports.Console()],
});
