import { z } from 'zod';

// Nigerian mobile numbers: 10 digits after the country code, starting 70/71/80/81/90/91.
const NATIONAL = /^[789][01]\d{8}$/;

function toE164(raw: string): string | null {
  const digits = raw.replace(/[\s\-().]/g, '');
  const national = digits.replace(/^\+?234/, '').replace(/^0/, '');
  if (/[^\d+]/.test(digits) || !NATIONAL.test(national)) return null;
  return `+234${national}`;
}

/** Accepts 0803..., 803..., 234803... and +234803...; outputs E.164. */
export const phoneSchema = z
  .string({ error: 'Enter a phone number' })
  .transform((value, ctx) => {
    const phone = toE164(value);
    if (!phone) {
      ctx.addIssue({
        code: 'custom',
        message: 'Enter a valid Nigerian mobile number',
      });
      return z.NEVER;
    }
    return phone;
  });
