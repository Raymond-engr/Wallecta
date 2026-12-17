import { describe, expect, it } from 'vitest';
import { phoneSchema } from '../phone';

describe('phoneSchema', () => {
  it.each([
    '08031234567',
    '8031234567',
    '2348031234567',
    '+2348031234567',
    '0803 123 4567',
    '0803-123-4567',
  ])('turns %s into E.164', (input) => {
    expect(phoneSchema.parse(input)).toBe('+2348031234567');
  });

  it.each([
    '',
    '12345',
    '0603123456',
    '+2348031234',
    '+448031234567',
    'phone',
    '080312345678',
  ])('rejects %j', (input) => {
    expect(phoneSchema.safeParse(input).success).toBe(false);
  });
});
