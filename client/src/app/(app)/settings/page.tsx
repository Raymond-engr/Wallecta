import type { Metadata } from "next";
import { BackButton } from "@/components/app/back-button";
import { PageHeader } from "@/components/app/page-header";
import { redirect } from "next/navigation";
import { AccountInformation } from "@/components/settings/account-information";
import { BeneficiariesPanel } from "@/components/settings/beneficiaries-panel";
import { settingsSections } from "@/components/settings/data";
import { DeleteAccountPanel } from "@/components/settings/delete-account-panel";
import { PreferencesPanel } from "@/components/settings/preferences-panel";
import { QuickActions } from "@/components/settings/quick-actions";
import { SecurityPanel } from "@/components/settings/security-panel";
import { SettingsHeader } from "@/components/settings/settings-header";
import { SettingsNav } from "@/components/settings/settings-nav";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Settings" };

/**
 * Single centered list-and-detail flow at all widths: `/settings` shows the
 * list, `/settings?section=<id>` shows a top-left Back button + the section content.
 */
export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ section?: string }>;
}) {
  const { section } = await searchParams;
  if (section === "help") redirect("/support");
  const matched = settingsSections.find(({ id }) => id === section);
  const active = matched ?? settingsSections[0];
  const hasExplicitSection = Boolean(matched);

  return (
    <div className="grid grid-cols-1 gap-6 lg:gap-8">
      <div className={hasExplicitSection ? "hidden" : "block"}>
        <SettingsHeader />
      </div>

      <div className="grid grid-cols-1 items-start gap-4">
        <SettingsNav active={active.id} hasExplicitSection={hasExplicitSection} />

        <div
          className={cn(
            "min-w-0 grid-cols-1 gap-3",
            hasExplicitSection ? "grid" : "hidden",
          )}
        >
          {hasExplicitSection && (
            <div className="flex items-center gap-3 pb-1">
              <BackButton href="/settings" ariaLabel="Back to settings" />
              <PageHeader className="min-w-0" title={active.title} />
            </div>
          )}

          {active.id === "account" && (
            <>
              <AccountInformation />
              <QuickActions />
            </>
          )}
          {active.id === "security" && <SecurityPanel />}
          {active.id === "beneficiaries" && <BeneficiariesPanel />}
          {(active.id === "notifications" ||
            active.id === "appearance" ||
            active.id === "language" ||
            active.id === "privacy") && <PreferencesPanel section={active.id} />}
          {active.id === "delete-account" && <DeleteAccountPanel />}
        </div>
      </div>
    </div>
  );
}
