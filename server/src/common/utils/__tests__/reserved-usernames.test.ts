import { describe, expect, it } from 'vitest';
import { isReservedUsername, RESERVED_USERNAMES } from '../reserved-usernames';

describe('RESERVED_USERNAMES (decision D-16)', () => {
  it('holds exactly the names the owner chose', () => {
    expect([...RESERVED_USERNAMES].sort()).toEqual(
      [
        'admin',
        'billing',
        'help',
        'official',
        'root',
        'security',
        'staff',
        'support',
        'system',
        'team',
        'wallecta',
      ].sort()
    );
  });

  it('every entry is lowercase, so it can match the lowercase username column', () => {
    for (const name of RESERVED_USERNAMES)
      expect(name).toBe(name.toLowerCase());
  });
});

describe('isReservedUsername', () => {
  it('is true for every reserved name', () => {
    for (const name of RESERVED_USERNAMES) {
      expect(isReservedUsername(name)).toBe(true);
    }
  });

  it('ignores case, surrounding spaces and a leading @', () => {
    expect(isReservedUsername('Admin')).toBe(true);
    expect(isReservedUsername('  SUPPORT ')).toBe(true);
    expect(isReservedUsername('@wallecta')).toBe(true);
    expect(isReservedUsername(' @Official')).toBe(true);
  });

  it('is false for other names, including ones that only contain a reserved word', () => {
    for (const name of [
      'ada',
      'adminx',
      'wallecta2',
      'mysupport',
      'sys',
      'te',
      '',
      '@',
    ]) {
      expect(isReservedUsername(name)).toBe(false);
    }
  });

  it('does not treat a second @ or an inner space as the reserved name', () => {
    expect(isReservedUsername('@@admin')).toBe(false);
    expect(isReservedUsername('ad min')).toBe(false);
  });
});
