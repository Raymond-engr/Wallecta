import type { Metadata } from "next";
import { ProfileHeader } from "@/components/profile/profile-header";
import { ProfileSummary } from "@/components/profile/profile-summary";
import { ProfileTabs } from "@/components/profile/profile-tabs";

export const metadata: Metadata = { title: "Profile" };

/** Figma 37:579. Spacing: header to summary 42px, summary to tabs 16px. */
export default function ProfilePage() {
  return (
    <div className="flex flex-col gap-[42px]">
      <ProfileHeader />
      <div className="flex flex-col gap-4">
        <ProfileSummary />
        <ProfileTabs />
      </div>
    </div>
  );
}
