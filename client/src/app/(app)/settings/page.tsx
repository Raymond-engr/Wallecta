import type { Metadata } from "next";
import { AccountInformation } from "@/components/settings/account-information";
import { settingsSections } from "@/components/settings/data";
import { QuickActions } from "@/components/settings/quick-actions";
import { SectionPlaceholder } from "@/components/settings/section-placeholder";
import { SettingsHeader } from "@/components/settings/settings-header";
import { SettingsNav } from "@/components/settings/settings-nav";

export const metadata: Metadata = { title: "Settings" };

/** Figma 40:831. Two columns (420 / 680, 9px gap) from xl. The section comes from `?section=`. */
export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ section?: string }> }) {
  const { section } = await searchParams;
  const active = settingsSections.find(({ id }) => id === section) ?? settingsSections[0];

  return (
    <div className="grid grid-cols-1 gap-[42px]">
      <SettingsHeader />
      <div className="grid grid-cols-1 items-start gap-3 xl:grid-cols-[minmax(0,420fr)_minmax(0,680fr)] xl:gap-x-[9px]">
        <SettingsNav active={active.id} />
        <div className="grid min-w-0 grid-cols-1 gap-3">
          {active.id === "account" ? (
            <>
              <AccountInformation />
              <QuickActions />
            </>
          ) : (
            <SectionPlaceholder section={active} />
          )}
        </div>
      </div>
    </div>
  );
}
