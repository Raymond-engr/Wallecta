import jwt from 'jsonwebtoken';
import { describe, expect, it } from 'vitest';
import { env } from '../../../config/env';
import { AppError } from '../../errors';
import { signAccessToken, verifyAccessToken } from '../jwt';

const claims = {
  sub: '0194f5a0-7b1c-7a2e-9d3c-5e6f7a8b9c0d',
  role: 'USER' as const,
  sid: 'session-1',
};

describe('access tokens', () => {
  it('round-trips the claims', () => {
    expect(verifyAccessToken(signAccessToken(claims))).toEqual(claims);
  });

  it('expires after the configured time', () => {
    const expired = jwt.sign(
      { role: 'USER', sid: 's' },
      env.JWT_ACCESS_SECRET,
      {
        subject: claims.sub,
        issuer: 'wallecta-api',
        expiresIn: -10,
      }
    );
    expect(() => verifyAccessToken(expired)).toThrow(AppError);
  });

  it('rejects a token signed with another secret, the none algorithm, or odd claims', () => {
    const forged = jwt.sign(
      { role: 'USER', sid: 's' },
      'another-secret-another-secret-123456',
      { subject: claims.sub, issuer: 'wallecta-api' }
    );
    const none = `${Buffer.from('{"alg":"none"}').toString('base64url')}.${Buffer.from(JSON.stringify({ sub: claims.sub, role: 'SUPER_ADMIN', sid: 's' })).toString('base64url')}.`;
    const odd = jwt.sign({ role: 'EMPEROR', sid: 's' }, env.JWT_ACCESS_SECRET, {
      subject: claims.sub,
      issuer: 'wallecta-api',
    });
    for (const token of [forged, none, odd, 'garbage', '']) {
      expect(() => verifyAccessToken(token)).toThrow(
        expect.objectContaining({ code: 'UNAUTHORIZED' })
      );
    }
  });
});
