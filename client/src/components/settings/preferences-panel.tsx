"use client";

import { ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { ErrorFallback } from "@/components/app/state-notice";
import { normaliseApiError } from "@/lib/api-error";
import { control } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { useGetPreferencesQuery, useUpdatePreferencesMutation } from "@/store/api/authApi";
import type { UserPreferences } from "@/types/api/auth";
import type { SettingsSectionId } from "./data";
import { panel } from "./styles";

type ToggleRowProps = {
  id: string;
  title: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
};

function ToggleRow({ id, title, description, checked, disabled, onChange }: ToggleRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border-[0.5px] border-brand/15 bg-canvas px-4 py-3.5">
      <div className="min-w-0">
        <label htmlFor={id} className="block cursor-pointer text-xs font-semibold text-navy">
          {title}
        </label>
        <p className="mt-0.5 text-xs text-navy/70">{description}</p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors disabled:opacity-50",
          checked ? "bg-brand" : "bg-navy/20",
        )}
      >
        <span
          className={cn(
            "inline-block size-4 rounded-full bg-white transition-transform",
            checked ? "translate-x-6" : "translate-x-1",
          )}
        />
      </button>
    </div>
  );
}

export function PreferencesPanel({
  section,
}: {
  section: Extract<SettingsSectionId, "notifications" | "appearance" | "language" | "privacy">;
}) {
  const {
    data,
    isLoading: prefsLoading,
    isError: prefsError,
    refetch: refetchPrefs,
  } = useGetPreferencesQuery();
  const [updatePreferences, { isLoading }] = useUpdatePreferencesMutation();

  const prefs: UserPreferences = data?.data ?? {
    emailAlerts: true,
    pushAlerts: true,
    smsAlerts: false,
    marketingEmails: false,
    language: "en-NG",
    hideBalancesOnDashboard: false,
  };

  if (prefsLoading && !data) {
    return (
      <section aria-label="Loading preferences" className={cn(panel, "px-4 py-6 sm:px-6")}>
        <div className="h-6 w-48 animate-pulse rounded-lg bg-surface" />
        <div className="mt-5 space-y-2.5">
          {[0, 1, 2].map((idx) => (
            <div key={idx} className="h-16 animate-pulse rounded-xl bg-surface" />
          ))}
        </div>
      </section>
    );
  }

  if (prefsError && !data) {
    return (
      <section aria-label="Preferences error" className={cn(panel, "px-4 py-6 sm:px-6")}>
        <ErrorFallback
          title="Unable to load your preferences"
          onRetry={() => refetchPrefs()}
        />
      </section>
    );
  }

  const patch = async (updates: Partial<UserPreferences>, toastText = "Preferences saved") => {
    try {
      await updatePreferences(updates).unwrap();
      toast.success(toastText);
    } catch (err) {
      toast.error(normaliseApiError(err).message);
    }
  };

  if (section === "notifications") {
    return (
      <section aria-labelledby="notifications-heading" className={cn(panel, "px-4 py-6 sm:px-6")}>
        <h2 id="notifications-heading" className="text-base font-bold text-navy sm:text-lg">
          Notification Preferences
        </h2>
        <p className="mt-1 text-xs text-navy/70">
          Choose how you receive transaction alerts, security OTPs, and rate updates.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-2.5">
          <ToggleRow
            id="pref-email-alerts"
            title="Email Transaction Alerts"
            description="Receipts, deposits, and withdrawal confirmations via email."
            checked={prefs.emailAlerts}
            disabled={isLoading}
            onChange={(v) => patch({ emailAlerts: v })}
          />
          <ToggleRow
            id="pref-push-alerts"
            title="Push Notifications"
            description="Instant status updates for gift cards, crypto, and bills."
            checked={prefs.pushAlerts}
            disabled={isLoading}
            onChange={(v) => patch({ pushAlerts: v })}
          />
          <ToggleRow
            id="pref-sms-alerts"
            title="SMS Alerts"
            description="Critical account security and payout SMS notifications."
            checked={prefs.smsAlerts}
            disabled={isLoading}
            onChange={(v) => patch({ smsAlerts: v })}
          />
          <ToggleRow
            id="pref-marketing"
            title="Rate & Promo Updates"
            description="Occasional updates on gift card rate boosts and new features."
            checked={prefs.marketingEmails}
            disabled={isLoading}
            onChange={(v) => patch({ marketingEmails: v })}
          />
        </div>
      </section>
    );
  }

  if (section === "appearance") {
    return (
      <section aria-labelledby="appearance-heading" className={cn(panel, "px-4 py-6 sm:px-6")}>
        <h2 id="appearance-heading" className="text-base font-bold text-navy sm:text-lg">
          Appearance
        </h2>
        <p className="mt-1 text-xs text-navy/70">
          Wallecta dashboard surfaces use the high-clarity light theme for accurate figure scanning.
        </p>

        <div className="mt-5 rounded-xl border border-brand/20 bg-surface p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-navy">App Surface Theme</p>
              <p className="mt-0.5 text-xs text-navy/70">Light mode is active across all signed-in screens.</p>
            </div>
            <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">
              Light
            </span>
          </div>
        </div>
      </section>
    );
  }

  if (section === "language") {
    return (
      <section aria-labelledby="language-heading" className={cn(panel, "px-4 py-6 sm:px-6")}>
        <h2 id="language-heading" className="text-base font-bold text-navy sm:text-lg">
          Language &amp; Region
        </h2>
        <p className="mt-1 text-xs text-navy/70">
          Set your preferred language and regional currency formatting.
        </p>

        <div className="mt-5 max-w-sm">
          <label htmlFor="pref-language" className="mb-1.5 block text-xs font-semibold text-navy">
            Display Language
          </label>
          <div className="relative">
            <select
              id="pref-language"
              value={prefs.language}
              disabled={isLoading}
              onChange={(e) => patch({ language: e.target.value as UserPreferences["language"] })}
              className={cn(control, "w-full appearance-none pl-3.5 pr-9")}
            >
              <option value="en-NG">English (Nigeria · NGN)</option>
              <option value="en-GB">English (United Kingdom · NGN)</option>
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-navy/60"
              aria-hidden
            />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="privacy-heading" className={cn(panel, "px-4 py-6 sm:px-6")}>
      <h2 id="privacy-heading" className="text-base font-bold text-navy sm:text-lg">
        Privacy Controls
      </h2>
      <p className="mt-1 text-xs text-navy/70">
        Control how your wallet balance and profile details appear on this device.
      </p>

      <div className="mt-5 grid grid-cols-1 gap-2.5">
        <ToggleRow
          id="pref-hide-balances"
          title="Hide Wallet Balances by Default"
          description="Mask NGN figures on the dashboard until you tap the eye icon."
          checked={prefs.hideBalancesOnDashboard}
          disabled={isLoading}
          onChange={(v) => patch({ hideBalancesOnDashboard: v })}
        />
      </div>
    </section>
  );
}
