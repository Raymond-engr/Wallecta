import type { RequestHandler } from 'express';
import { features, type FeatureName } from '../../config/features';
import { AppError } from '../errors';

/** 503 FEATURE_DISABLED while the flag is off. Read on every request, so tests and flag changes apply at once. */
export function requireFeature(name: FeatureName): RequestHandler {
  return (_req, _res, next) => {
    if (!features[name]) throw new AppError('FEATURE_DISABLED');
    next();
  };
}
