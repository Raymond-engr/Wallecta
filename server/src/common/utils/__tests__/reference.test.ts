import { describe, expect, it } from 'vitest';
import { newReference } from '../reference';

describe('newReference', () => {
  it('has the WLT-YYYYMMDD-XXXXXX shape', () => {
    expect(newReference()).toMatch(/^WLT-\d{8}-[A-HJ-NP-Z2-9]{6}$/);
  });

  it('uses the Lagos date, which is UTC+1', () => {
    expect(newReference(new Date('2026-12-10T23:30:00Z'))).toMatch(
      /^WLT-20261211-/
    );
    expect(newReference(new Date('2026-12-10T22:30:00Z'))).toMatch(
      /^WLT-20261210-/
    );
  });

  it('does not repeat in a large sample', () => {
    const seen = new Set(Array.from({ length: 5000 }, () => newReference()));
    expect(seen.size).toBe(5000);
  });
});
