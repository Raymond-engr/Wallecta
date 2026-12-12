// Deep redaction for log metadata (ARCHITECTURE section 11: never log or return
// password, PIN, OTP, tokens, cookies, authorization, NIN, BVN, card codes, PAN,
// CVV, vendor secrets). It matches on key names, case and separator
// insensitively, at any depth, and returns a copy: callers' objects are never
// touched.

export const REDACTED = '[REDACTED]';

const MAX_DEPTH = 8;

// Keys that are sensitive only as a whole word ("pin" must not match "shipping").
const EXACT = new Set([
  'pin',
  'pinhash',
  'newpin',
  'oldpin',
  'currentpin',
  'transactionpin',
  'xtransactionpin',
  'otp',
  'otpcode',
  'xotpcode',
  'nin',
  'bvn',
  'pan',
  'cvv',
  'cvc',
]);

// Keys that are sensitive whenever they appear inside the name.
const CONTAINS = [
  'password',
  'passwd',
  'secret',
  'token',
  'authorization',
  'cookie',
  'apikey',
  'privatekey',
  'encryptionkey',
  'blindindexkey',
  'cardcode',
  'cardnumber',
  'idnumber',
  'passport',
  'encrypted',
];

const normalise = (key: string) => key.toLowerCase().replace(/[^a-z0-9]/g, '');

export function isSensitiveKey(key: string): boolean {
  const name = normalise(key);
  return EXACT.has(name) || CONTAINS.some((part) => name.includes(part));
}

function redactValue(
  value: unknown,
  depth: number,
  seen: WeakSet<object>
): unknown {
  if (value === null || typeof value !== 'object') {
    return typeof value === 'bigint' ? value.toString() : value;
  }
  if (depth >= MAX_DEPTH) return '[MaxDepth]';
  if (seen.has(value)) return '[Circular]';
  seen.add(value);

  try {
    if (Buffer.isBuffer(value)) return `[Buffer ${value.length} bytes]`;
    if (value instanceof Map) {
      return redactValue(Array.from(value.entries()), depth + 1, seen);
    }
    if (value instanceof Set) {
      return redactValue(Array.from(value.values()), depth + 1, seen);
    }
    if (Array.isArray(value)) {
      return value.map((item) => redactValue(item, depth + 1, seen));
    }
    // Dates, Prisma.Decimal and the like serialise themselves.
    const withToJson = value as { toJSON?: unknown };
    if (!(value instanceof Error) && typeof withToJson.toJSON === 'function') {
      const json: unknown = (withToJson.toJSON as () => unknown).call(value);
      return redactValue(json, depth + 1, seen);
    }

    const out: Record<string, unknown> = {};
    if (value instanceof Error) {
      out['name'] = value.name;
      out['message'] = value.message;
      if (value.stack !== undefined) out['stack'] = value.stack;
    }
    for (const [key, item] of Object.entries(value)) {
      out[key] = isSensitiveKey(key)
        ? REDACTED
        : redactValue(item, depth + 1, seen);
    }
    return out;
  } finally {
    // Only a cycle (an ancestor) is circular; the same object twice is fine.
    seen.delete(value);
  }
}

export function redact<T>(value: T): T {
  return redactValue(value, 0, new WeakSet()) as T;
}
