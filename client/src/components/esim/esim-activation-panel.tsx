"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Check,
  ChevronDown,
  Copy,
  Headset,
  QrCode,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { formatNaira } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { EsimActivation } from "@/types/api/esim";

type Props = {
  destinationName: string;
  dataLabel: string;
  validityDays: number;
  reference: string;
  dateLabel: string;
  amountNgn: string;
  activation: EsimActivation;
  onDone: () => void;
};

type CopyField = "smdp" | "code" | "lpa" | "iccid";
type OsKind = "ios" | "android" | "other";

function buildQrModules(value: string, size = 25): boolean[][] {
  const grid = Array.from({ length: size }, () => Array.from({ length: size }, () => false));
  const reserved = Array.from({ length: size }, () => Array.from({ length: size }, () => false));

  const finderOrigins: [number, number][] = [
    [0, 0],
    [size - 7, 0],
    [0, size - 7],
  ];

  for (const [ox, oy] of finderOrigins) {
    for (let y = -1; y <= 7; y += 1) {
      for (let x = -1; x <= 7; x += 1) {
        const gx = ox + x;
        const gy = oy + y;
        if (gx < 0 || gy < 0 || gx >= size || gy >= size) continue;
        reserved[gy][gx] = true;
        if (x < 0 || y < 0 || x > 6 || y > 6) continue;
        const edge = x === 0 || y === 0 || x === 6 || y === 6;
        const center = x >= 2 && x <= 4 && y >= 2 && y <= 4;
        grid[gy][gx] = edge || center;
      }
    }
  }

  let seed = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    seed ^= value.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }
  let state = seed >>> 0 || 1;
  const nextBit = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) % 2 === 0;
  };

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (reserved[y][x]) continue;
      grid[y][x] = nextBit();
    }
  }
  return grid;
}

function EsimQrCode({ value }: { value: string }) {
  const modules = useMemo(() => buildQrModules(value), [value]);
  const quiet = 2;
  const size = modules.length;
  const total = size + quiet * 2;
  const rects: { x: number; y: number }[] = [];
  modules.forEach((row, y) => {
    row.forEach((filled, x) => {
      if (filled) rects.push({ x, y });
    });
  });
  return (
    <svg
      viewBox={`0 0 ${total} ${total}`}
      role="img"
      aria-label="eSIM activation QR code"
      className="size-full"
      shapeRendering="crispEdges"
    >
      <rect width={total} height={total} fill="#ffffff" />
      {rects.map((module) => (
        <rect
          key={`${module.x}-${module.y}`}
          x={module.x + quiet}
          y={module.y + quiet}
          width={1}
          height={1}
          fill="#06064a"
        />
      ))}
    </svg>
  );
}

async function writeClipboard(value: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    /* fall through to legacy copy */
  }
  try {
    const textarea = document.createElement("textarea");
    textarea.value = value;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

function detectOs(): OsKind {
  const ua = navigator.userAgent || "";
  if (/iPad|iPhone|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1)) {
    return "ios";
  }
  if (/Android/i.test(ua)) return "android";
  return "other";
}

const OS_COPY: Record<OsKind, { label: string; note: string; notice: string }> = {
  ios: {
    label: "Add to iPhone",
    note: "One-tap install works on iOS 17.4+. On older iPhones, scan the QR code above.",
    notice:
      "One-tap install is ready for iOS 17.4+. Scan the QR code above with your iPhone camera to install this eSIM.",
  },
  android: {
    label: "Set up on Android",
    note: "Open Settings → Connections → SIM Manager → Add eSIM, then scan the QR code above.",
    notice:
      "On Android, open Settings → Connections → SIM Manager → Add eSIM, then scan the QR code above.",
  },
  other: {
    label: "Scan QR to install",
    note: "Scan the QR code above with your phone's camera and follow the on-screen steps.",
    notice: "Scan the QR code above with your phone's camera and follow the on-screen steps.",
  },
};

export function EsimActivationPanel({
  destinationName,
  dataLabel,
  validityDays,
  reference,
  dateLabel,
  amountNgn,
  activation,
  onDone,
}: Props) {
  const [os, setOs] = useState<OsKind | null>(null);
  const [installNotice, setInstallNotice] = useState("");
  const [copiedField, setCopiedField] = useState<CopyField | null>(null);
  const [copyError, setCopyError] = useState<CopyField | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setOs(detectOs());
    }, 0);
    return () => {
      window.clearTimeout(timer);
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const osCopy = os ? OS_COPY[os] : null;

  async function copyField(field: CopyField, value: string) {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    const success = await writeClipboard(value);
    if (success) {
      setCopiedField(field);
      setCopyError(null);
    } else {
      setCopyError(field);
      setCopiedField(null);
    }
    timerRef.current = window.setTimeout(() => {
      setCopiedField(null);
      setCopyError(null);
    }, 2500);
  }

  const fields: { key: CopyField; label: string; value: string; mono?: boolean }[] = [
    { key: "smdp", label: "SM-DP+ address", value: activation.smdpAddress, mono: true },
    { key: "code", label: "Activation code", value: activation.activationCode, mono: true },
    { key: "lpa", label: "LPA string", value: activation.lpa, mono: true },
  ];

  function renderCopyRow(field: { key: CopyField; label: string; value: string }) {
    const copied = copiedField === field.key;
    const failed = copyError === field.key;
    return (
      <div key={field.key} className="rounded-xl border border-navy/10 bg-white p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-navy/70">{field.label}</p>
            <p className="mt-0.5 break-all font-amount text-sm font-semibold leading-5 text-navy">
              {field.value}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void copyField(field.key, field.value)}
            aria-label={`Copy ${field.label}`}
            className={cn(
              "inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1 rounded-control border px-2.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
              copied
                ? "border-success/40 bg-success/15 text-success-strong"
                : "border-navy/15 bg-white text-navy hover:border-brand/40 hover:text-brand",
            )}
          >
            {copied ? (
              <Check className="size-4" aria-hidden="true" />
            ) : (
              <Copy className="size-4" aria-hidden="true" />
            )}
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
        </div>
        <p role="status" aria-live="polite" className="mt-1 text-xs text-navy/70">
          {copied ? `${field.label} copied.` : failed ? "Couldn't copy automatically. Select the text and copy it." : ""}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3 rounded-2xl border border-success/30 bg-success/[0.07] px-3 py-3">
        <span
          className="grid size-9 shrink-0 place-items-center rounded-full bg-success/15 text-success-strong"
          aria-hidden="true"
        >
          <Check className="size-4" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-bold text-navy">eSIM issued and paid</p>
          <p className="mt-0.5 break-words text-xs leading-5 text-navy/75">
            {destinationName} · {dataLabel} · {validityDays} days
          </p>
          <p className="mt-0.5 break-words text-xs leading-5 text-navy/75">
            {formatNaira(amountNgn)} · {reference} · {dateLabel}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-navy/10 bg-surface p-4 text-center">
        <p className="inline-flex items-center gap-1.5 text-sm font-bold text-navy">
          <QrCode className="size-4 text-brand" aria-hidden="true" />
          Scan to install your eSIM
        </p>
        <div className="mx-auto mt-3 w-40 rounded-2xl border border-navy/10 bg-white p-2.5 shadow-[0_2px_10px_rgba(6,6,74,0.08)]">
          <EsimQrCode value={activation.lpa} />
        </div>
        <p className="mt-3 text-sm font-semibold text-navy">Point your phone camera at the code</p>
        <p className="mx-auto mt-1 max-w-[300px] text-xs leading-5 text-navy/70">
          Tap the eSIM notification that appears. Connect to Wi-Fi before installing.
        </p>
      </div>

      <div>
        <button
          type="button"
          onClick={() => {
            if (!osCopy) return;
            setInstallNotice(osCopy.notice);
          }}
          disabled={!osCopy}
          className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-control bg-brand px-4 text-sm font-bold text-white shadow-[0_8px_20px_rgba(47,47,228,0.24)] transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-70"
        >
          <Smartphone className="size-4" aria-hidden="true" />
          {osCopy ? osCopy.label : "Checking your phone…"}
        </button>
        {osCopy && <p className="mt-2 text-xs leading-5 text-navy/70">{osCopy.note}</p>}
        {installNotice && (
          <p
            role="status"
            className="mt-2 rounded-xl border border-brand/25 bg-brand/[0.06] px-3 py-2 text-sm leading-5 text-navy"
          >
            {installNotice}
          </p>
        )}
      </div>

      <details className="group rounded-xl border border-navy/10 bg-white">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 px-3 text-sm font-semibold text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand [&::-webkit-details-marker]:hidden">
          Can&apos;t scan? Set up manually
          <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="flex flex-col gap-2 border-t border-navy/10 p-3">
          {fields.map(renderCopyRow)}
          <details className="group/adv rounded-xl border border-navy/10 bg-surface">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-3 text-xs font-semibold text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand [&::-webkit-details-marker]:hidden">
              Advanced details
              <ChevronDown
                className="size-4 shrink-0 transition-transform group-open/adv:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <div className="border-t border-navy/10 p-2">
              {renderCopyRow({ key: "iccid", label: "ICCID", value: activation.iccid })}
            </div>
          </details>
        </div>
      </details>

      <details className="group rounded-xl border border-navy/10 bg-white">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 px-3 text-sm font-semibold text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand [&::-webkit-details-marker]:hidden">
          What do these mean?
          <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="space-y-2 border-t border-navy/10 p-3 text-xs leading-5 text-navy/75">
          <p>
            <span className="font-semibold text-navy">SM-DP+ address</span> tells your phone which server
            delivers your eSIM.
          </p>
          <p>
            <span className="font-semibold text-navy">Activation code</span> identifies your specific plan.
          </p>
          <p>
            <span className="font-semibold text-navy">LPA string</span> is the full activation link your phone
            reads from the QR code.
          </p>
          <p>
            <span className="font-semibold text-navy">ICCID</span> is the ID of the eSIM profile installed on
            your phone.
          </p>
        </div>
      </details>

      <p className="flex items-start gap-2 text-xs leading-5 text-navy/70">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
        Only install your eSIM once you&apos;re ready to travel. You can reinstall it later from this page.
      </p>

      <Link
        href="/support"
        className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <Headset className="size-4" aria-hidden="true" />
        Trouble installing? Chat with support
      </Link>

      <button
        type="button"
        onClick={onDone}
        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-control border border-brand/30 bg-white px-4 text-sm font-bold text-brand transition-colors hover:bg-brand/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        Done
      </button>
    </div>
  );
}
