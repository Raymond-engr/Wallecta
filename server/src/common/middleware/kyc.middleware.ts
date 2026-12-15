import type { RequestHandler } from 'express';
import { AppError } from '../errors';

/** After `requireAuth`. The tier comes from the database on every request. */
export function requireKycTier(tier: 1 | 2): RequestHandler {
  return (req, _res, next) => {
    if (!req.auth) throw new AppError('UNAUTHORIZED');
    if (req.auth.kycTier < tier) {
      throw new AppError(
        'KYC_TIER_REQUIRED',
        `Tier ${tier} verification is required for this`,
        [{ field: 'kycTier', message: `Tier ${tier} required` }],
        { requiredTier: tier, currentTier: req.auth.kycTier }
      );
    }
    next();
  };
}
