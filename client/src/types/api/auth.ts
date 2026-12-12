export type UserRole = "USER" | "SUPER_ADMIN" | "FINANCE_OPS" | "KYC_SUPPORT";

export interface AuthUser {
  id: string;
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  phone: string;
  role: UserRole;
  kycTier: 0 | 1 | 2;
  referralCode: string;
}

export interface LoginArgs {
  email: string;
  password: string;
}

export interface RegisterArgs {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  phone: string;
  password: string;
  referralCode?: string;
}

export interface AuthSessionData {
  user: AuthUser;
  accessToken: string;
  featureFlags?: Record<string, boolean>;
}

export interface RefreshTokenData {
  accessToken: string;
}
