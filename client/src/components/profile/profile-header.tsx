import { ChevronDown, SquarePen } from "lucide-react";

/** Figma 37:739 to 37:741 and 37:776. */
export function ProfileHeader() {
  return (
    <header className="flex flex-wrap items-start justify-between gap-4 pt-[5px]">
      <div>
        {/* Figma says "Proflie" (typo). */}
        <p className="text-xs font-semibold leading-[18px] text-navy">Profile</p>
        <h1 className="mt-[5px] text-4xl font-bold leading-10 text-navy sm:text-5xl sm:leading-[48px]">Your Profile</h1>
        <p className="mt-[15px] max-w-[520px] text-base leading-[normal] text-navy/60">
          View and manage your personal information, account details and verification status.
        </p>
      </div>
      {/* TODO: edit flow. The chevron is in the design; nothing opens from it yet. */}
      <button type="button" className="flex h-[38px] w-[120px] items-center justify-between rounded-lg border-[0.5px] border-brand/20 px-[5.5px] text-xs font-semibold leading-[18px] text-brand transition-colors hover:bg-brand/5 sm:mr-5 sm:mt-[42px]">
        <SquarePen className="size-5" strokeWidth={1.5} aria-hidden />
        Edit Profile
        <ChevronDown className="size-3" aria-hidden />
      </button>
    </header>
  );
}
