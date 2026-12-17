import type { RequestHandler } from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthContext } from '../../types/auth';

const { features } = vi.hoisted(() => ({
  features: {
    dedicatedVirtualAccounts: false,
    autoBankPayouts: false,
    virtualCards: false,
    cryptoRamp: false,
  },
}));
vi.mock('../../../config/features', () => ({ features }));

import { buildTestApp } from '../../../../tests/helpers/app';
import {
  requireFeature,
  requireKycTier,
  requireMainWeb,
  requireRole,
} from '..';

let auth: AuthContext | undefined;
const asAuth: RequestHandler = (req, _res, next) => {
  if (auth) req.auth = auth;
  next();
};
const ok: RequestHandler = (_req, res) => {
  res.json({ ok: true });
};

const app = buildTestApp((a) => {
  a.get('/feature', requireFeature('virtualCards'), ok);
  a.get('/crypto', requireMainWeb, requireFeature('cryptoRamp'), ok);
  a.get('/admin', asAuth, requireRole('FINANCE_OPS'), ok);
  a.get('/tier2', asAuth, requireKycTier(2), ok);
});

const user = (overrides: Partial<AuthContext>): AuthContext => ({
  userId: 'u',
  role: 'USER',
  kycTier: 0,
  sessionId: 's',
  isReviewSandbox: false,
  ...overrides,
});

beforeEach(() => {
  auth = undefined;
  features.virtualCards = false;
  features.cryptoRamp = false;
});

describe('requireFeature', () => {
  it('answers 503 FEATURE_DISABLED while the flag is off, and passes when on', async () => {
    const off = await request(app).get('/feature');
    expect(off.status).toBe(503);
    expect((off.body as { error: { code: string } }).error.code).toBe(
      'FEATURE_DISABLED'
    );
    features.virtualCards = true;
    expect((await request(app).get('/feature')).status).toBe(200);
  });
});

describe('requireMainWeb', () => {
  it('lets only web_main through, and a missing header is refused too', async () => {
    features.cryptoRamp = true;
    for (const surface of [
      undefined,
      'companion',
      'mobile',
      'WEB_MAIN',
      'anything',
    ]) {
      const req = request(app).get('/crypto');
      const res = await (surface ? req.set('X-App-Surface', surface) : req);
      expect(res.status).toBe(403);
      expect((res.body as { error: { code: string } }).error.code).toBe(
        'SURFACE_RESTRICTED'
      );
    }
    expect(
      (await request(app).get('/crypto').set('X-App-Surface', 'web_main'))
        .status
    ).toBe(200);
  });

  it('refuses web_main sent from another browser origin, accepts the main one', async () => {
    features.cryptoRamp = true;
    const base = () =>
      request(app).get('/crypto').set('X-App-Surface', 'web_main');
    expect(
      (await base().set('Origin', 'https://app.wallecta.test')).status
    ).toBe(403);
    expect((await base().set('Origin', 'https://evil.test')).status).toBe(403);
    expect((await base().set('Origin', 'https://wallecta.test/')).status).toBe(
      200
    );
  });

  it('runs before the feature flag, so companion callers see 403 even when the flag is off', async () => {
    const res = await request(app)
      .get('/crypto')
      .set('X-App-Surface', 'mobile');
    expect(res.status).toBe(403);
  });
});

describe('requireRole', () => {
  it('allows the listed role and SUPER_ADMIN, refuses others', async () => {
    auth = user({ role: 'FINANCE_OPS' });
    expect((await request(app).get('/admin')).status).toBe(200);
    auth = user({ role: 'SUPER_ADMIN' });
    expect((await request(app).get('/admin')).status).toBe(200);
    auth = user({ role: 'KYC_SUPPORT' });
    expect((await request(app).get('/admin')).status).toBe(403);
    auth = user({ role: 'USER' });
    expect((await request(app).get('/admin')).status).toBe(403);
  });

  it('answers 401 when nobody is signed in', async () => {
    expect((await request(app).get('/admin')).status).toBe(401);
  });
});

describe('requireKycTier', () => {
  it('answers KYC_TIER_REQUIRED below the tier and passes at or above it', async () => {
    auth = user({ kycTier: 1 });
    const low = await request(app).get('/tier2');
    expect(low.status).toBe(403);
    expect(low.body).toMatchObject({
      error: {
        code: 'KYC_TIER_REQUIRED',
        data: { requiredTier: 2, currentTier: 1 },
      },
    });
    auth = user({ kycTier: 2 });
    expect((await request(app).get('/tier2')).status).toBe(200);
  });
});
