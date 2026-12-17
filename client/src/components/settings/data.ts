import {
  Bell,
  Bookmark,
  Globe,
  Headset,
  LockKeyhole,
  ShieldCheck,
  SunMedium,
  Trash2,
  User,
  type LucideIcon,
} from "lucide-react";

export type SettingsSectionId =
  | "account"
  | "security"
  | "beneficiaries"
  | "notifications"
  | "appearance"
  | "language"
  | "privacy"
  | "help"
  | "delete-account";

export type SettingsSection = {
  id: SettingsSectionId;
  title: string;
  description: string;
  icon: LucideIcon;
  tone?: "default" | "danger";
  /** Optional direct destination instead of a `/settings?section=` panel. */
  href?: string;
};

export const settingsSections: SettingsSection[] = [
  {
    id: "account",
    title: "Account & Profile",
    description: "Personal details, KYC tier, quick actions",
    icon: User,
  },
  {
    id: "security",
    title: "Security & PIN",
    description: "Transaction PIN, password, 2FA",
    icon: ShieldCheck,
  },
  {
    id: "beneficiaries",
    title: "Saved Beneficiaries",
    description: "Phones, meters, banks, @tags",
    icon: Bookmark,
  },
  {
    id: "notifications",
    title: "Notifications",
    description: "Email, push, SMS preferences",
    icon: Bell,
  },
  {
    id: "appearance",
    title: "Appearance",
    description: "Theme and display preferences",
    icon: SunMedium,
  },
  {
    id: "language",
    title: "Language",
    description: "Language and regional format",
    icon: Globe,
  },
  {
    id: "privacy",
    title: "Privacy",
    description: "Balance visibility and data controls",
    icon: LockKeyhole,
  },
  {
    id: "help",
    title: "Help & Support",
    description: "FAQs, live chat, customer support",
    icon: Headset,
    href: "/support",
  },
  {
    id: "delete-account",
    title: "Delete Account",
    description: "Permanently close your Wallecta account",
    icon: Trash2,
    tone: "danger",
  },
];
