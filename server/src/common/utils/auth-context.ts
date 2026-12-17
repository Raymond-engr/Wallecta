import { prisma } from '../../config/prisma';
import { redis } from '../../config/redis';
import { AppError } from '../errors';
import type { AuthContext } from '../types/auth';
import { verifyAccessToken } from './jwt';

/**
 * Turns an access token into an AuthContext, or throws. Shared by `requireAuth`
 * and the socket handshake so both apply the same rules: valid token, live
 * session in Redis, user exists and is not deleted or suspended. The role and
 * KYC tier come from the database, not the token, so changes apply at once.
 */
export async function authenticateAccessToken(
  token: string
): Promise<AuthContext> {
  const claims = verifyAccessToken(token);
  const [sessionLive, user] = await Promise.all([
    redis.exists(`session:${claims.sid}`),
    prisma.user.findUnique({
      where: { id: claims.sub },
      select: {
        id: true,
        role: true,
        kycTier: true,
        isReviewSandbox: true,
        isSuspended: true,
        deletedAt: true,
      },
    }),
  ]);
  if (!sessionLive || !user || user.deletedAt)
    throw new AppError(
      'UNAUTHORIZED',
      'Your session has expired. Sign in again'
    );
  if (user.isSuspended) throw new AppError('ACCOUNT_SUSPENDED');
  return {
    userId: user.id,
    role: user.role,
    kycTier: user.kycTier,
    sessionId: claims.sid,
    isReviewSandbox: user.isReviewSandbox,
  };
}
