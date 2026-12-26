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
  location?: string;
  dateOfBirth?: string;
  hasTransactionPin?: boolean;
}

export interface UpdateProfileArgs {
  firstName: string;
  lastName: string;
  phone: string;
  location?: string;
  dateOfBirth?: string;
}

export interface ChangePasswordArgs {
  currentPassword: string;
  newPassword: string;
}

export interface UpdateTransactionPinArgs {
  currentPin?: string;
  newPin: string;
}

export interface DeleteAccountArgs {
  confirmation: "DELETE";
}

export type BeneficiaryType = "PHONE" | "METER" | "SMARTCARD" | "BANK" | "P2P";

export interface SavedBeneficiary {
  id: string;
  type: BeneficiaryType;
  label: string;
  identifier: string;
  provider?: string;
  bankCode?: string;
  accountName?: string;
  createdAtLabel: string;
}

export interface CreateBeneficiaryArgs {
  type: BeneficiaryType;
  label: string;
  identifier: string;
  provider?: string;
  bankCode?: string;
  accountName?: string;
}

export interface UserPreferences {
  emailAlerts: boolean;
  pushAlerts: boolean;
  smsAlerts: boolean;
  marketingEmails: boolean;
  language: "en-NG" | "en-GB";
  hideBalancesOnDashboard: boolean;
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
