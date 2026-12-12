import { Bell, Globe, Headset, LockKeyhole, ShieldCheck, SunMedium, User, type LucideIcon } from "lucide-react";

export type SettingsSection = {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
};

// Descriptions for Language and Help & Support are copies of the Privacy line in the design; confirm the real text.
export const settingsSections: SettingsSection[] = [
  { id: "account", title: "Account", description: "Personal information, email, phone", icon: User },
  { id: "security", title: "Security", description: "Password, 2FA, login activity", icon: ShieldCheck },
  { id: "notifications", title: "Notifications", description: "Email, push, SMS preference", icon: Bell },
  { id: "appearance", title: "Appearance", description: "Theme, Language, display", icon: SunMedium },
  { id: "language", title: "Language", description: "Data sharing, account visibility", icon: Globe },
  { id: "privacy", title: "Privacy", description: "Data sharing, account visibility", icon: LockKeyhole },
  { id: "help", title: "Help & Support", description: "FAQs, live chat, and customer support", icon: Headset },
];
