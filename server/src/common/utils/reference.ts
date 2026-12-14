import { randomInt } from 'node:crypto';

// No 0/O/1/I: references get read out over the phone.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** `WLT-YYYYMMDD-XXXXXX`. The date is the Africa/Lagos business day. The DB unique index is the final guard. */
export function newReference(now: Date = new Date()): string {
  const day = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Lagos',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
    .format(now)
    .replaceAll('-', '');
  let suffix = '';
  for (let i = 0; i < 6; i += 1) suffix += ALPHABET[randomInt(ALPHABET.length)];
  return `WLT-${day}-${suffix}`;
}
