"use client";

import { useEffect, useId, useRef } from "react";
import Link from "next/link";
import { Delete, Loader2, LockKeyhole } from "lucide-react";
import { PIN_LENGTH } from "@/lib/pin-lockout";
import { cn } from "@/lib/utils";

type PinPadProps = {
  value: string;
  onChange: (next: string) => void;
  onSubmit: () => void;
  isSubmitting?: boolean;
  error?: string;
  disabled?: boolean;
  locked?: boolean;
  lockRemainingLabel?: string;
  submitLabel?: string;
  submittingLabel?: string;
  submitAmount?: string;
  length?: number;
};

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "clear", "0", "back"] as const;

export function PinPad({
  value,
  onChange,
  onSubmit,
  isSubmitting = false,
  error,
  disabled = false,
  locked = false,
  lockRemainingLabel = "30:00",
  submitLabel = "Confirm & pay",
  submittingLabel = "Processing payment…",
  submitAmount,
  length: pinLength = PIN_LENGTH,
}: PinPadProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const errorId = useId();
  const statusId = useId();
  const inputDisabled = disabled || locked || isSubmitting;

  useEffect(() => {
    if (!inputDisabled) inputRef.current?.focus({ preventScroll: true });
  }, [inputDisabled]);

  const pressKey = (key: (typeof KEYS)[number]) => {
    if (inputDisabled) return;
    if (key === "clear") onChange("");
    else if (key === "back") onChange(value.slice(0, -1));
    else if (value.length < pinLength) onChange(value + key);
  };

  const status = locked
    ? "PIN entry is locked"
    : value.length === pinLength
      ? `${pinLength}-digit PIN entered. Press ${submitLabel} to continue.`
      : `${value.length} of ${pinLength} digits entered`;

  return (
    <div>
      <div
        className="relative grid gap-3"
        style={{ gridTemplateColumns: `repeat(${pinLength}, minmax(0, 1fr))` }}
        onClick={() => {
          if (!inputDisabled) inputRef.current?.focus({ preventScroll: true });
        }}
      >
        {Array.from({ length: pinLength }).map((_, index) => {
          const filled = index < value.length;
          const active = index === value.length && !inputDisabled;
          return (
            <span
              key={index}
              aria-hidden="true"
              className={cn(
                "grid h-12 w-full place-items-center rounded-xl border bg-surface transition-colors",
                filled ? "border-brand/60" : "border-navy/45",
                active && "border-brand ring-2 ring-brand/20",
              )}
            >
              {filled && <span className="size-2.5 rounded-full bg-navy" />}
            </span>
          );
        })}
        <input
          ref={inputRef}
          type="password"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="one-time-code"
          maxLength={pinLength}
          value={value}
          disabled={inputDisabled}
          aria-label={`${pinLength}-digit transaction PIN`}
          aria-invalid={Boolean(error)}
          aria-describedby={[error ? errorId : null, statusId].filter(Boolean).join(" ")}
          onChange={(event) => {
            if (inputDisabled) return;
            onChange(event.target.value.replace(/\D/g, "").slice(0, pinLength));
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              if (!inputDisabled) onSubmit();
            }
          }}
          className="absolute inset-0 z-10 h-full w-full cursor-text opacity-0 disabled:cursor-not-allowed"
        />
      </div>

      <p id={statusId} aria-live="polite" className="sr-only">
        {status}
      </p>

      {error && !locked && (
        <p id={errorId} role="alert" className="mt-3 text-sm font-semibold leading-5 text-danger-strong">
          {error}
        </p>
      )}

      {locked && (
        <div className="mt-3 rounded-control border border-danger/30 bg-danger/10 p-3 text-sm text-navy">
          <p role="alert" className="font-semibold">
            Too many incorrect PIN attempts. Payments are locked for 30 minutes.
          </p>
          <p className="mt-1 text-navy/75">
            Try again in <span aria-hidden="true" className="font-amount font-bold tabular-nums">{lockRemainingLabel}</span>
            <span className="sr-only">30 minutes</span>.
          </p>
          <div className="mt-2 flex flex-wrap gap-x-4">
            <Link
              href="/settings?section=security"
              className="inline-flex min-h-11 items-center text-sm font-semibold text-brand underline underline-offset-2"
            >
              Reset PIN in Settings
            </Link>
            <Link
              href="/support"
              className="inline-flex min-h-11 items-center text-sm font-semibold text-brand underline underline-offset-2"
            >
              Contact support
            </Link>
          </div>
        </div>
      )}

      <div role="group" aria-label="PIN keypad" className="mt-4 grid grid-cols-3 gap-2">
        {KEYS.map((key) => {
          if (key === "clear") {
            return (
              <button
                key={key}
                type="button"
                disabled={inputDisabled}
                onClick={() => pressKey(key)}
                className="min-h-12 rounded-xl border border-navy/15 bg-surface text-sm font-semibold text-navy transition-colors hover:bg-brand/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Clear
              </button>
            );
          }
          if (key === "back") {
            return (
              <button
                key={key}
                type="button"
                disabled={inputDisabled}
                onClick={() => pressKey(key)}
                aria-label="Backspace"
                className="grid min-h-12 place-items-center rounded-xl border border-navy/15 bg-surface text-navy transition-colors hover:bg-brand/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Delete className="size-5" aria-hidden="true" />
              </button>
            );
          }
          return (
            <button
              key={key}
              type="button"
              disabled={inputDisabled}
              onClick={() => pressKey(key)}
              className="min-h-12 rounded-xl border border-navy/15 bg-surface font-amount text-base font-bold text-navy transition-colors hover:bg-brand/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {key}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onSubmit}
        disabled={isSubmitting || disabled || locked}
        className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-control bg-brand px-4 text-sm font-bold text-white shadow-[0_8px_20px_rgba(47,47,228,0.24)] transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <LockKeyhole className="size-4" aria-hidden="true" />
        )}
        <span>{isSubmitting ? submittingLabel : submitLabel}</span>
        {submitAmount && !isSubmitting && (
          <span className="border-l border-white/30 pl-2.5 font-amount tabular-nums">{submitAmount}</span>
        )}
      </button>

      <p className="mt-3 text-center text-sm text-navy/70">
        Forgot your PIN?{" "}
        <Link
          href="/settings?section=security"
          className="inline-flex min-h-11 items-center font-semibold text-brand underline underline-offset-2"
        >
          Reset it in Settings
        </Link>
      </p>
    </div>
  );
}
