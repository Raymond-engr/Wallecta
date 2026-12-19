import { describe, expect, it } from 'vitest';
import {
  deviceIdSchema,
  emailSchema,
  loginSchemas,
  newPasswordSchema,
  otpCodeSchema,
  pinSchema,
  registerSchemas,
  usernameSchema,
} from '../auth.schema';

const valid = {
  firstName: 'Ada',
  lastName: 'Obi-Eze',
  username: 'adaobi',
  phone: '08031234567',
  email: 'ada@example.com',
  password: 'long enough',
};

describe('register input', () => {
  it('accepts a complete form and normalises it', () => {
    const out = registerSchemas.body.parse({
      ...valid,
      email: '  ADA@Example.COM ',
      username: ' AdaObi ',
      referralCode: ' wlt4k9zq ',
    });
    expect(out).toMatchObject({
      email: 'ada@example.com',
      username: 'adaobi',
      phone: '+2348031234567',
      referralCode: 'WLT4K9ZQ',
    });
  });

  it('accepts accented and hyphenated names, refuses digits and symbols', () => {
    for (const name of [
      'Chidiebere',
      'Ngozi-Eze',
      "O'Brien",
      'José',
      'Mary Ann',
    ])
      expect(
        registerSchemas.body.safeParse({ ...valid, firstName: name }).success
      ).toBe(true);
    for (const name of ['', '  ', 'Ada2', 'Ada<script>', 'x'.repeat(51)])
      expect(
        registerSchemas.body.safeParse({ ...valid, firstName: name }).success
      ).toBe(false);
  });

  it('refuses a phone that is not a Nigerian mobile number', () => {
    for (const phone of ['12345', '+1 202 555 0100', 'abc'])
      expect(registerSchemas.body.safeParse({ ...valid, phone }).success).toBe(
        false
      );
  });

  it('refuses a referral code that cannot exist', () => {
    for (const code of ['abc', 'has space1', 'toolongcode123'])
      expect(
        registerSchemas.body.safeParse({ ...valid, referralCode: code }).success
      ).toBe(false);
  });
});

describe('username', () => {
  it('is lowercase letters and digits, 3 to 20', () => {
    expect(usernameSchema.parse('AdaObi99')).toBe('adaobi99');
    for (const bad of [
      'ab',
      'a'.repeat(21),
      'ada_obi',
      'ada.obi',
      'ada obi',
      'ada-obi',
      '@ada',
    ])
      expect(usernameSchema.safeParse(bad).success).toBe(false);
  });

  it('refuses reserved names in any letter case', () => {
    for (const bad of ['admin', 'ADMIN', 'wallecta', 'support'])
      expect(usernameSchema.safeParse(bad).success).toBe(false);
  });
});

describe('email, password, codes', () => {
  it('lowercases and trims an email, and refuses a malformed one', () => {
    expect(emailSchema.parse(' A@B.co ')).toBe('a@b.co');
    for (const bad of [
      '',
      'a',
      'a@',
      '@b.co',
      'a b@c.co',
      `${'a'.repeat(250)}@b.co`,
    ])
      expect(emailSchema.safeParse(bad).success).toBe(false);
  });

  it('a new password is 8 to 128 characters and is never trimmed', () => {
    expect(newPasswordSchema.safeParse('1234567').success).toBe(false);
    expect(newPasswordSchema.safeParse('x'.repeat(129)).success).toBe(false);
    expect(newPasswordSchema.parse('  spaces kept  ')).toBe('  spaces kept  ');
  });

  it('a login password has no policy, only a ceiling', () => {
    expect(
      loginSchemas.body.safeParse({ email: 'a@b.co', password: 'x' }).success
    ).toBe(true);
    expect(
      loginSchemas.body.safeParse({ email: 'a@b.co', password: '' }).success
    ).toBe(false);
    expect(
      loginSchemas.body.safeParse({
        email: 'a@b.co',
        password: 'x'.repeat(257),
      }).success
    ).toBe(false);
  });

  it('one-time codes are exactly 6 digits', () => {
    expect(otpCodeSchema.safeParse('012345').success).toBe(true);
    for (const bad of ['12345', '1234567', 'abcdef', '12 345', '１２３４５６'])
      expect(otpCodeSchema.safeParse(bad).success).toBe(false);
  });

  it('a transaction PIN is exactly 4 digits', () => {
    expect(pinSchema.safeParse('0123').success).toBe(true);
    // The old 6-digit PINs and 6-digit codes are not PINs.
    for (const bad of ['123', '12345', '012345', 'abcd', '12 34', '１２３４'])
      expect(pinSchema.safeParse(bad).success).toBe(false);
  });

  it('a device id is 8 to 128 safe characters', () => {
    expect(deviceIdSchema.safeParse('dev-7f3a9c21').success).toBe(true);
    for (const bad of [
      'short',
      'has space here',
      'x'.repeat(129),
      'a/b/c/d/e/f',
    ])
      expect(deviceIdSchema.safeParse(bad).success).toBe(false);
  });
});
