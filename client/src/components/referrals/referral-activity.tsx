"use client";

import { UserRound } from "lucide-react";
import { formatNaira } from "@/lib/money";
import { cn } from "@/lib/utils";
import { useGetReferralSummaryQuery } from "@/store/api/walletApi";
import type { ReferralActivityItem, ReferralActivityStatus } from "@/types/api/referrals";
import { panel } from "./styles";

const statusStyles: Record<ReferralActivityStatus, { label: string; tone: string }> = {
  REWARDED: { label: "Rewarded", tone: "bg-success/20 text-success-strong" },
  SIGNED_UP: { label: "Signed up", tone: "bg-brand/10 text-brand" },
  PENDING: { label: "Pending", tone: "bg-pending/20 text-navy" },
};

function ActivityRow({ item }: { item: ReferralActivityItem }) {
  const status = statusStyles[item.status];
  const initials = item.referredUser
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <li className="flex items-center justify-between gap-3 py-3">
      <div className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden
          className="grid size-9 shrink-0 place-items-center rounded-full bg-brand/10 font-amount text-xs font-bold text-brand"
        >
          {initials || <UserRound className="size-4" />}
        </span>
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-navy">{item.referredUser}</p>
          <p className="mt-0.5 text-[11px] text-navy/65">{item.dateLabel}</p>
        </div>
      </div>

      <div className="flex shrink-0 flex-col items-end gap-1">
        <span
          className={cn(
            "font-amount text-xs font-bold tabular-nums",
            item.status === "REWARDED" ? "text-success-strong" : "text-navy/60",
          )}
        >
          {item.status === "REWARDED" ? `+${formatNaira(item.bonusEarned)}` : "Bonus pending"}
        </span>
        <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold leading-none", status.tone)}>
          {status.label}
        </span>
      </div>
    </li>
  );
}

/** Compact referral activity list. The response shape is stubbed in `src/types/api/referrals.ts`. */
export function ReferralActivity() {
  const { data, isLoading, isError, refetch } = useGetReferralSummaryQuery();
  const activity = data?.data.activity ?? [];

  return (
    <section aria-labelledby="referral-activity" className={cn(panel, "p-5 sm:p-6")}>
      <div className="flex items-center justify-between gap-2">
        <h2 id="referral-activity" className="text-sm font-semibold leading-[14px] text-navy">
          Referral Activity
        </h2>
        {activity.length > 0 && (
          <span className="text-[11px] font-medium text-navy/60">
            {activity.length} recent {activity.length === 1 ? "referral" : "referrals"}
          </span>
        )}
      </div>

      {isLoading && activity.length === 0 ? (
        <div className="mt-4 space-y-2.5">
          {[0, 1, 2].map((idx) => (
            <div key={idx} className="h-14 animate-pulse rounded-xl bg-surface" />
          ))}
        </div>
      ) : isError ? (
        <div className="mt-4 flex flex-col items-start gap-2 rounded-2xl bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-navy/70">We could not load your referral activity.</p>
          <button
            type="button"
            onClick={() => refetch()}
            className="text-xs font-semibold text-brand hover:underline"
          >
            Try again
          </button>
        </div>
      ) : activity.length === 0 ? (
        <p className="mt-4 text-xs text-navy/65">
          No referrals yet. Share your link above and your activity will show up here.
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-navy/10">
          {activity.map((item) => (
            <ActivityRow key={item.id} item={item} />
          ))}
        </ul>
      )}
    </section>
  );
}
