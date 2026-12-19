"use client";

import { useEffect, useId, useRef, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, X } from "lucide-react";
import { cn } from "@/lib/utils";

const subscribeMounted = () => () => {};

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

let openSheetCount = 0;

function lockBackground() {
  openSheetCount += 1;
  if (openSheetCount > 1) return;
  const shell = document.getElementById("app-shell");
  if (shell) {
    shell.setAttribute("inert", "");
    shell.setAttribute("aria-hidden", "true");
  }
  document.body.style.overflow = "hidden";
}

function unlockBackground() {
  openSheetCount = Math.max(0, openSheetCount - 1);
  if (openSheetCount > 0) return;
  const shell = document.getElementById("app-shell");
  if (shell) {
    shell.removeAttribute("inert");
    shell.removeAttribute("aria-hidden");
  }
  document.body.style.overflow = "";
}

type SheetProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  onBack?: () => void;
  backLabel?: string;
  preventClose?: boolean;
  className?: string;
  initialFocusRef?: React.RefObject<HTMLElement | null>;
};

/**
 * Accessible modal sheet: portals to body, makes the app shell inert, traps
 * focus, closes on Escape/backdrop, and restores focus to the trigger on close.
 */
export function Sheet({
  open,
  onClose,
  title,
  children,
  onBack,
  backLabel = "Go back",
  preventClose = false,
  className,
  initialFocusRef,
}: SheetProps) {
  const mounted = useSyncExternalStore(
    subscribeMounted,
    () => true,
    () => false,
  );
  const titleId = useId();
  const panelRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const preventCloseRef = useRef(preventClose);

  useEffect(() => {
    onCloseRef.current = onClose;
    preventCloseRef.current = preventClose;
  }, [onClose, preventClose]);

  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    if (!panel) return;

    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    lockBackground();

    const focusTarget = initialFocusRef?.current ?? panel;
    focusTarget.focus({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (preventCloseRef.current) return;
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;

      const focusables = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => el.getClientRects().length > 0 && !el.hasAttribute("inert"),
      );
      if (focusables.length === 0) {
        event.preventDefault();
        panel.focus({ preventScroll: true });
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      const inside = active instanceof HTMLElement && panel.contains(active);

      if (event.shiftKey) {
        if (!inside || active === first || active === panel) {
          event.preventDefault();
          last.focus();
        }
      } else if (!inside || active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      unlockBackground();
      if (previous && document.contains(previous)) {
        previous.focus({ preventScroll: true });
      }
    };
  }, [open, initialFocusRef]);

  if (!mounted || !open) return null;

  const requestClose = () => {
    if (!preventCloseRef.current) onCloseRef.current();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-navy/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      <section
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          "max-h-[92dvh] w-full overflow-y-auto rounded-t-[24px] border border-navy/10 bg-canvas px-5 pb-6 pt-2.5 shadow-[0_-12px_36px_rgba(6,6,74,0.2)] outline-none sm:max-w-[480px] sm:rounded-[24px] sm:pb-6 sm:shadow-[0_24px_60px_rgba(6,6,74,0.24)]",
          "motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-4 motion-safe:duration-200",
          className,
        )}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-navy/20 sm:hidden" aria-hidden="true" />
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                aria-label={backLabel}
                className="grid size-11 shrink-0 place-items-center rounded-full bg-surface text-navy transition-colors hover:bg-brand/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
              </button>
            )}
            <h2 id={titleId} className="truncate text-base font-bold text-navy">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={requestClose}
            disabled={preventClose}
            aria-label="Close dialog"
            className="grid size-11 shrink-0 place-items-center rounded-full bg-surface text-navy transition-colors hover:bg-brand/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </section>
    </div>,
    document.body,
  );
}
