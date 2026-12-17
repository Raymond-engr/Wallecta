import { describe, expect, it } from 'vitest';
import { allowedOrigins, isAllowedOrigin, normalizeOrigin } from '../origins';

describe('origins', () => {
  it('normalises case and trailing slashes', () => {
    expect(normalizeOrigin(' https://Wallecta.com/ ')).toBe(
      'https://wallecta.com'
    );
  });

  it('allows the listed origins and the main web origin only', () => {
    expect(allowedOrigins()).toEqual([
      'https://wallecta.test',
      'https://app.wallecta.test',
    ]);
    expect(isAllowedOrigin('https://app.wallecta.test/')).toBe(true);
    expect(isAllowedOrigin('https://evil.test')).toBe(false);
  });
});
