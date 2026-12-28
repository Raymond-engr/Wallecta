"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, ChevronRight, ShieldCheck, SquarePen, X } from "lucide-react";
import { toast } from "sonner";
import { ErrorFallback } from "@/components/app/state-notice";
import { normaliseApiError } from "@/lib/api-error";
import { control } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { updateProfileSchema } from "@/lib/validations/settings";
import { useGetMeQuery, useUpdateProfileMutation } from "@/store/api/authApi";
import { useAppSelector } from "@/store/hooks";
import { panel } from "./styles";

const kycTierLabels: Record<0 | 1 | 2, string> = {
  0: "Tier 0 · Basic",
  1: "Tier 1 · NIN/BVN Verified",
  2: "Tier 2 · Fully Verified",
};

export function AccountInformation() {
  const authUser = useAppSelector((s) => s.auth.user);
  const { data: meData, isLoading: meLoading, isError: meError, refetch: refetchMe } = useGetMeQuery();
  const user = meData?.data ?? authUser;

  const [updateProfile, { isLoading }] = useUpdateProfileMutation();
  const [editing, setEditing] = useState(false);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const fullName = user ? `${user.firstName} ${user.lastName}` : "Vivian Verem";
  const initials = user
    ? `${user.firstName[0] ?? ""}${user.lastName[0] ?? ""}`.toUpperCase() || "VV"
    : "VV";
  const kycTier = user?.kycTier ?? 0;

  const startEditing = () => {
    setFirstName(user?.firstName ?? "");
    setLastName(user?.lastName ?? "");
    setPhone(user?.phone ?? "");
    setLocation(user?.location ?? "");
    setDateOfBirth(user?.dateOfBirth ?? "");
    setFieldErrors({});
    setEditing(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    const parsed = updateProfileSchema.safeParse({
      firstName,
      lastName,
      phone,
      location,
      dateOfBirth,
    });

    if (!parsed.success) {
      const errs: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const key = String(issue.path[0] ?? "form");
        if (!errs[key]) errs[key] = issue.message;
      });
      setFieldErrors(errs);
      return;
    }

    try {
      const res = await updateProfile(parsed.data).unwrap();
      toast.success(res.message || "Profile updated");
      setEditing(false);
    } catch (err) {
      const normalised = normaliseApiError(err);
      if (Object.keys(normalised.fields).length > 0) {
        setFieldErrors(normalised.fields);
      } else {
        toast.error(normalised.message);
      }
    }
  };

  const rows = [
    { label: "Full Name", value: fullName },
    { label: "Username", value: `@${user?.username ?? "vivian"}` },
    { label: "Email Address", value: user?.email ?? "vivian@wallecta.com" },
    { label: "Phone Number", value: user?.phone ?? "+2348012345678", numeric: true },
    { label: "Location", value: user?.location ?? "Lagos, Nigeria" },
    { label: "Date of Birth", value: user?.dateOfBirth ?? "1995-01-12", numeric: true },
  ];

  const verificationChecks = [
    { label: "Email Verified", done: true },
    { label: "Phone Verified", done: true },
    { label: "Identity (NIN/BVN)", done: kycTier >= 1 },
    { label: "ID & Liveness Check", done: kycTier >= 2 },
  ];

  return (
    <section
      aria-labelledby="account-information"
      className={cn(panel, "px-4 py-6 sm:px-6")}
    >
      {/* Profile summary header consolidated from /profile */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3.5">
          <div
            aria-hidden
            className="grid size-14 shrink-0 place-items-center rounded-full bg-brand text-lg font-bold text-white sm:size-16 sm:text-xl"
          >
            {initials}
          </div>
          <div className="min-w-0">
            <h2 id="account-information" className="truncate text-lg font-bold text-navy">
              {fullName}
            </h2>
            <p className="truncate text-xs font-medium text-navy/70">
              @{user?.username ?? "vivian"} · {user?.email ?? "vivian@wallecta.com"}
            </p>
            <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-success/15 px-2.5 py-0.5 text-xs font-semibold text-success-strong">
              <Check className="size-3.5" strokeWidth={2.2} aria-hidden />
              {kycTierLabels[kycTier]}
            </div>
          </div>
        </div>

        {!editing ? (
          <button
            type="button"
            onClick={startEditing}
            disabled={!user}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-control border border-brand/25 bg-surface px-3.5 text-xs font-semibold text-brand transition-colors hover:bg-brand/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <SquarePen className="size-4" strokeWidth={1.75} aria-hidden />
            Edit Profile
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-control border border-navy/15 bg-canvas px-3 text-xs font-semibold text-navy transition-colors hover:bg-surface"
          >
            <X className="size-4" aria-hidden />
            Cancel
          </button>
        )}
      </div>

      {meLoading && !user ? (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {[0, 1, 2, 3].map((idx) => (
            <div key={idx} className="h-14 animate-pulse rounded-xl bg-surface" />
          ))}
        </div>
      ) : meError && !user ? (
        <ErrorFallback
          className="mt-6"
          title="Unable to load your profile"
          onRetry={() => refetchMe()}
        />
      ) : editing ? (
        <form onSubmit={handleSave} className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="profile-first-name" className="mb-1.5 block text-xs font-semibold text-navy">
              First Name
            </label>
            <input
              id="profile-first-name"
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="Vivian"
              className={cn(control, "w-full px-3.5 placeholder:text-navy/65")}
            />
            {fieldErrors.firstName && (
              <p className="mt-1 text-xs font-medium text-danger-strong">{fieldErrors.firstName}</p>
            )}
          </div>

          <div>
            <label htmlFor="profile-last-name" className="mb-1.5 block text-xs font-semibold text-navy">
              Last Name
            </label>
            <input
              id="profile-last-name"
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Verem"
              className={cn(control, "w-full px-3.5 placeholder:text-navy/65")}
            />
            {fieldErrors.lastName && (
              <p className="mt-1 text-xs font-medium text-danger-strong">{fieldErrors.lastName}</p>
            )}
          </div>

          <div>
            <label htmlFor="profile-phone" className="mb-1.5 block text-xs font-semibold text-navy">
              Phone Number
            </label>
            <input
              id="profile-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+2348012345678"
              className={cn(control, "font-amount tabular-nums w-full px-3.5 placeholder:text-navy/65")}
            />
            {fieldErrors.phone && (
              <p className="mt-1 text-xs font-medium text-danger-strong">{fieldErrors.phone}</p>
            )}
          </div>

          <div>
            <label htmlFor="profile-location" className="mb-1.5 block text-xs font-semibold text-navy">
              Location
            </label>
            <input
              id="profile-location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Lagos, Nigeria"
              className={cn(control, "w-full px-3.5 placeholder:text-navy/65")}
            />
            {fieldErrors.location && (
              <p className="mt-1 text-xs font-medium text-danger-strong">{fieldErrors.location}</p>
            )}
          </div>

          <div>
            <label htmlFor="profile-dob" className="mb-1.5 block text-xs font-semibold text-navy">
              Date of Birth
            </label>
            <input
              id="profile-dob"
              type="date"
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
              className={cn(control, "font-amount tabular-nums w-full px-3.5")}
            />
          </div>

          <div className="flex items-end sm:justify-end">
            <button
              type="submit"
              disabled={isLoading}
              className="h-11 w-full rounded-control bg-brand px-5 text-xs font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-60 sm:w-auto"
            >
              {isLoading ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      ) : (
        <>
          <dl className="mt-6 divide-y divide-brand/15 border-t border-brand/15">
            {rows.map(({ label, value, numeric }) => (
              <div
                key={label}
                className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-[150px_minmax(0,1fr)] sm:items-center"
              >
                <dt className="text-xs font-medium text-navy/65">{label}</dt>
                <dd
                  className={cn(
                    "break-words text-xs font-semibold text-navy",
                    numeric && "font-amount tabular-nums",
                  )}
                >
                  {value}
                </dd>
              </div>
            ))}
          </dl>

          {/* Consolidated verification status checklist */}
          <div className="mt-4 border-t border-brand/15 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-brand" aria-hidden />
                <h3 className="text-xs font-bold text-navy">Verification Details</h3>
              </div>
              {kycTier < 2 && (
                <Link
                  href="/kyc"
                  className="inline-flex items-center gap-0.5 text-xs font-semibold text-brand hover:underline"
                >
                  Upgrade KYC <ChevronRight className="size-3.5" aria-hidden />
                </Link>
              )}
            </div>

            <ul className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {verificationChecks.map(({ label, done }) => (
                <li key={label} className="flex items-center gap-2.5 text-xs text-navy">
                  <span
                    aria-hidden
                    className={cn(
                      "grid size-5 shrink-0 place-items-center rounded-full",
                      done ? "bg-success text-white" : "bg-navy/10 text-navy/50",
                    )}
                  >
                    <Check className="size-3.5" strokeWidth={2.2} />
                  </span>
                  <span className={done ? "font-semibold text-navy" : "text-navy/65"}>{label}</span>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </section>
  );
}
