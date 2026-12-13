import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AccountInformation } from "@/components/settings/account-information";
import { BeneficiariesPanel } from "@/components/settings/beneficiaries-panel";
import { settingsSections } from "@/components/settings/data";
import { DeleteAccountPanel } from "@/components/settings/delete-account-panel";
import { PreferencesPanel } from "@/components/settings/preferences-panel";
import { QuickActions } from "@/components/settings/quick-actions";
import { SectionPlaceholder } from "@/components/settings/section-placeholder";
import { SecurityPanel } from "@/components/settings/security-panel";
import { SettingsHeader } from "@/components/settings/settings-header";
import { SettingsNav } from "@/components/settings/settings-nav";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Settings" };

/**
 * Mobile (`< xl`): list-and-detail flow (`/settings` shows the list,
 * `/settings?section=<id>` shows a top-left Back button + the section content).
 * Desktop (`xl+`): two-column layout (420 / 680, 9px gap).
 */
export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ section?: string }>;
}) {
  const { section } = await searchParams;
  const matched = settingsSections.find(({ id }) => id === section);
  const active = matched ?? settingsSections[0];
  const hasExplicitSection = Boolean(matched);

  return (
    <div className="grid grid-cols-1 gap-6 lg:gap-8">
      <div className={hasExplicitSection ? "hidden xl:block" : "block"}>
        <SettingsHeader />
      </div>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,420fr)_minmax(0,680fr)] xl:gap-x-[9px]">
        <SettingsNav active={active.id} hasExplicitSection={hasExplicitSection} />

        <div
          className={cn(
            "min-w-0 grid-cols-1 gap-3",
            hasExplicitSection ? "grid" : "hidden xl:grid",
          )}
        >
          {hasExplicitSection && (
            <div className="flex items-center gap-3 pb-1 xl:hidden">
              <Link
                href="/settings"
                aria-label="Back to settings"
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-navy/15 bg-canvas px-3.5 text-xs font-semibold text-navy transition-colors hover:bg-brand/5"
              >
                <ArrowLeft className="size-4" aria-hidden />
                <span>Settings</span>
              </Link>
              <h1 className="truncate text-lg font-bold text-navy">{active.title}</h1>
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
          {active.id === "help" && <SectionPlaceholder section={active} />}
          {active.id === "delete-account" && <DeleteAccountPanel />}
        </div>
      </div>
    </div>
  );
}
