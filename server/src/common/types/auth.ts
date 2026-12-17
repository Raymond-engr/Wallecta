import type { Role } from '../../generated/prisma/client';

export type AppSurface = 'web_main' | 'companion' | 'mobile';

/** What `requireAuth` puts on `req.auth` (CONTRACTS section 6). */
export type AuthContext = {
  userId: string;
  role: Role;
  kycTier: number;
  sessionId: string;
  isReviewSandbox: boolean;
};
