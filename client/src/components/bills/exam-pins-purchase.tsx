"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Copy,
  CreditCard,
  LockKeyhole,
  ReceiptText,
  ShieldCheck,
} from "lucide-react";
import { PinPad } from "@/components/app/pin-pad";
import { Sheet } from "@/components/app/sheet";
import { DetailList } from "@/components/bills/detail-list";
import { BillHistoryCard } from "@/components/bills/history-card";
import { PurchaseHelpCard } from "@/components/bills/help-card";
import { PurchaseWalletCard } from "@/components/bills/wallet-card";
import { normaliseApiError } from "@/lib/api-error";
import { examBoardById, examBoards, MAX_EXAM_PINS } from "@/lib/exam-pins-catalog";
import { useIdempotencyKey } from "@/lib/idempotency";
import { formatNaira } from "@/lib/money";
import { isInvalidPinError, usePinLockout } from "@/lib/pin-lockout";
import { withPin } from "@/lib/pin-vault";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { useGetWalletQuery } from "@/store/api/walletApi";
import { useBuyExamPinsMutation } from "@/store/api/servicesApi";
import type { BillHistoryRecord, ExamPinReceipt } from "@/types/api/bills";

const EXAM_PIN_LENGTH = 4;

type SheetStep = "closed" | "review" | "pin" | "success";

function clampQty(value: number) {
  if (!Number.isFinite(value)) return 1;
  return Math.min(MAX_EXAM_PINS, Math.max(1, Math.floor(value)));
}

function CopyValueButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const timeout = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timeout.current) window.clearTimeout(timeout.current);
    };
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      if (timeout.current) window.clearTimeout(timeout.current);
      timeout.current = window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable — users can still select the text */
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`Copy ${label}`}
      className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-brand/25 bg-white px-3 text-xs font-semibold text-brand transition-colors hover:bg-brand/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
    >
      {copied ? (
        <Check className="size-3.5" aria-hidden="true" />
      ) : (
        <Copy className="size-3.5" aria-hidden="true" />
      )}
      <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
    </button>
  );
}

type ExamPinsPurchaseProps = {
  initialExam?: string;
  initialQty?: string;
};

export function ExamPinsPurchase({ initialExam, initialQty }: ExamPinsPurchaseProps) {
  const initialBoard = examBoards.find((board) => board.id === initialExam) ?? examBoards[0];
  const initialQuantity = clampQty(Number(initialQty) || 1);

  const { data: walletRes } = useGetWalletQuery();
  const [buyExamPins, { isLoading: isBuying }] = useBuyExamPinsMutation();
  const idempotencyKey = useIdempotencyKey();
  const lockout = usePinLockout();

  const [boardId, setBoardId] = useState(initialBoard.id);
  const [quantity, setQuantity] = useState(initialQuantity);
  const [sheetStep, setSheetStep] = useState<SheetStep>("closed");
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState("");
  const [receipt, setReceipt] = useState<ExamPinReceipt | null>(null);
  const [retryNotice, setRetryNotice] = useState("");

  const payingRef = useRef(false);
  const buyHeadingRef = useRef<HTMLHeadingElement | null>(null);

  const board = examBoardById(boardId);
  const unitPrice = Number(board.priceNgn);
  const total = unitPrice * quantity;
  const totalMoney = total.toFixed(2);
  const totalLabel = formatNaira(totalMoney, { decimals: 0 });
  const unitLabel = formatNaira(board.priceNgn, { decimals: 0 });
  const balance = walletRes?.data.availableBalance
    ? Number(walletRes.data.availableBalance)
    : 204678.33;
  const balanceAfter = balance - total;
  const shortfall = Math.max(0, total - balance);
  const insufficient = shortfall > 0.005;

  function changeBoard(nextBoardId: string) {
    if (nextBoardId === boardId) return;
    setBoardId(nextBoardId);
    setRetryNotice("");
    setPinError("");
    idempotencyKey.renew();
  }

  function changeQuantity(next: number) {
    const clamped = clampQty(next);
    if (clamped === quantity) return;
    setQuantity(clamped);
    setRetryNotice("");
    setPinError("");
    idempotencyKey.renew();
  }

  function openReview() {
    setPin("");
    setPinError("");
    setSheetStep("review");
  }

  function closeSheet() {
    if (isBuying) return;
    const leaving = sheetStep;
    setSheetStep("closed");
    setPin("");
    setPinError("");
    if (leaving === "success") setReceipt(null);
  }

  function focusBuy() {
    setSheetStep("closed");
    setPin("");
    setPinError("");
    window.setTimeout(() => {
      buyHeadingRef.current?.scrollIntoView({ block: "start" });
      buyHeadingRef.current?.focus({ preventScroll: true });
    }, 0);
  }

  function applyRecord(record: BillHistoryRecord) {
    const boardName = record.details.find((row) => row.label === "Board")?.value;
    const nextBoard =
      examBoards.find(
        (item) => item.shortName === boardName || record.title.startsWith(item.shortName),
      ) ?? examBoards[0];
    const quantityLabel = record.details.find((row) => row.label === "Quantity")?.value ?? "";
    const parsedQuantity = Number(quantityLabel.match(/\d+/)?.[0] ?? 1);

    setBoardId(nextBoard.id);
    setQuantity(clampQty(parsedQuantity));
    setRetryNotice("Retry details loaded from your refunded order. Check them and continue.");
    setSheetStep("closed");
    setPin("");
    setPinError("");
    setReceipt(null);
    idempotencyKey.renew();
    window.setTimeout(() => {
      buyHeadingRef.current?.scrollIntoView({ block: "start" });
      buyHeadingRef.current?.focus({ preventScroll: true });
    }, 0);
  }

  async function submitPurchase() {
    if (payingRef.current || isBuying || lockout.isLocked) return;
    if (pin.length !== EXAM_PIN_LENGTH) {
      setPinError(`Enter your ${EXAM_PIN_LENGTH}-digit transaction PIN.`);
      return;
    }
    if (insufficient) {
      setPinError("");
      setSheetStep("review");
      return;
    }

    payingRef.current = true;
    setPinError("");
    try {
      const result = await withPin(pin, () =>
        buyExamPins({
          idempotencyKey: idempotencyKey.get(),
          boardId: board.id,
          quantity,
        }).unwrap(),
      );
      lockout.reset();
      idempotencyKey.renew();
      setPin("");
      setRetryNotice("");
      setReceipt(result.data);
      setSheetStep("success");
    } catch (error) {
      const normalised = normaliseApiError(
        error,
        "We couldn't complete this order. Check your transaction history before trying again.",
      );
      if (isInvalidPinError(normalised)) {
        const result = lockout.recordFailure();
        setPin("");
        if (!result.locked) {
          setPinError(
            `Incorrect PIN. ${result.attemptsLeft} ${
              result.attemptsLeft === 1 ? "attempt" : "attempts"
            } remaining.`,
          );
        } else {
          setPinError("");
        }
      } else if (normalised.code === "INSUFFICIENT_FUNDS" || normalised.code === "AMOUNT_LIMIT") {
        setPinError("");
        setSheetStep("review");
      } else {
        setPinError(normalised.message);
      }
    } finally {
      payingRef.current = false;
    }
  }

  const sheetTitle =
    sheetStep === "review"
      ? "Confirm payment"
      : sheetStep === "pin"
        ? "Enter transaction PIN"
        : sheetStep === "success"
          ? "Your exam PINs"
          : "";

  return (
    <div>
      <header className="mb-4">
        <h1 className="text-xl font-bold leading-tight tracking-[-0.02em] text-navy sm:text-2xl">
          Exam Pins
        </h1>
        <p className="mt-1 text-sm leading-6 text-navy/70">
          Buy WAEC, NECO, NABTEB and NBAIS result checker PINs from your NGN wallet.
        </p>
      </header>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,657fr)_minmax(0,433fr)] xl:gap-6">
        <div className="min-w-0">
          <section id="exam-pins-buy" aria-labelledby="exam-pins-buy-title" className={cn(card, "p-4 sm:p-5")}>
            <div className="border-b border-navy/10 pb-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2
                    id="exam-pins-buy-title"
                    ref={buyHeadingRef}
                    tabIndex={-1}
                    className="text-base font-bold text-navy outline-none sm:text-lg"
                  >
                    Buy exam result PINs
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-navy/70">
                    Pick an exam body, choose quantity and pay from your wallet.
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1.5 text-xs font-semibold text-brand">
                  <LockKeyhole className="size-3.5" aria-hidden="true" /> Secured by PIN
                </span>
              </div>
            </div>

            {retryNotice && (
              <p
                role="status"
                className="mt-4 rounded-xl border border-brand/25 bg-brand/[0.06] px-3 py-2.5 text-sm leading-6 text-navy"
              >
                {retryNotice}
              </p>
            )}

            <div className="pt-4">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-sm font-semibold text-navy">
                  <span className="grid size-5 place-items-center rounded-full bg-brand/10 font-amount text-[11px] font-bold text-brand">
                    1
                  </span>
                  Select exam
                </span>
                <span className="text-xs text-navy/70">Sample prices</span>
              </div>

              <div role="group" aria-label="Exam body" className="grid grid-cols-2 gap-2">
                {examBoards.map((item) => {
                  const active = item.id === boardId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => changeBoard(item.id)}
                      aria-pressed={active}
                      className={cn(
                        "flex min-h-[104px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-2xl border px-2 py-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                        active
                          ? "border-brand bg-brand/[0.06] shadow-[0_2px_10px_rgba(47,47,228,0.12)]"
                          : "border-navy/15 bg-surface hover:border-brand/35",
                      )}
                    >
                      <span
                        className={cn(
                          "grid size-9 place-items-center rounded-xl text-xs font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_2px_6px_rgba(6,6,74,0.14)]",
                          item.gradientClass,
                        )}
                        aria-hidden="true"
                      >
                        {item.mark}
                      </span>
                      <span className="break-words text-center text-xs font-bold leading-tight text-navy sm:text-sm">
                        {item.name}
                      </span>
                      <span className="font-amount text-xs font-semibold tabular-nums text-brand">
                        {formatNaira(item.priceNgn, { decimals: 0 })}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-sm font-semibold text-navy">
                  <span className="grid size-5 place-items-center rounded-full bg-brand/10 font-amount text-[11px] font-bold text-brand">
                    2
                  </span>
                  Quantity
                </span>
                <span className="text-xs text-navy/70">Max {MAX_EXAM_PINS} per order</span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div
                  role="group"
                  aria-label="Number of PINs"
                  className="inline-flex items-center rounded-xl border border-navy/15 bg-surface"
                >
                  <button
                    type="button"
                    onClick={() => changeQuantity(quantity - 1)}
                    disabled={quantity <= 1}
                    aria-label="Remove one PIN"
                    className="grid size-11 shrink-0 place-items-center rounded-l-xl font-amount text-lg font-bold text-brand transition-colors hover:bg-brand/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:text-navy/30 disabled:hover:bg-transparent"
                  >
                    −
                  </button>
                  <span
                    aria-live="polite"
                    className="w-11 shrink-0 text-center font-amount text-base font-bold tabular-nums text-navy"
                  >
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => changeQuantity(quantity + 1)}
                    disabled={quantity >= MAX_EXAM_PINS}
                    aria-label="Add one PIN"
                    className="grid size-11 shrink-0 place-items-center rounded-r-xl font-amount text-lg font-bold text-brand transition-colors hover:bg-brand/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:text-navy/30 disabled:hover:bg-transparent"
                  >
                    +
                  </button>
                </div>
                <p className="min-w-0 break-words text-right text-xs leading-5 text-navy/70">
                  {quantity} {quantity === 1 ? "PIN" : "PINs"} · {board.name}
                </p>
              </div>

              <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-brand/15 bg-brand/[0.04] px-3 py-2.5">
                <ReceiptText className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
                <p className="text-xs leading-5 text-navy/75">
                  Your PIN and serial number appear on screen after payment. Keep them safe.
                </p>
              </div>
            </div>

            <div className="pt-4">
              <div className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-navy">
                <span className="grid size-5 place-items-center rounded-full bg-brand/10 font-amount text-[11px] font-bold text-brand">
                  3
                </span>
                Payment method
              </div>

              <div className="flex items-center gap-2.5 rounded-xl border border-brand bg-brand/[0.04] p-3 shadow-[inset_0_0_0_1px_rgba(47,47,228,0.16)]">
                <span
                  className="grid size-8 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand"
                  aria-hidden="true"
                >
                  <CreditCard className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-navy">NGN Wallet</p>
                  <p className="mt-0.5 text-xs leading-5 text-navy/70">
                    Balance: <span className="font-amount font-semibold tabular-nums">{formatNaira(balance.toFixed(2))}</span>
                  </p>
                </div>
                <span
                  className="grid size-5 shrink-0 place-items-center rounded-full bg-brand text-white"
                  aria-hidden="true"
                >
                  <Check className="size-3" strokeWidth={3} />
                </span>
              </div>
            </div>

            <div aria-live="polite" className="mt-4 rounded-2xl border border-navy/10 bg-surface p-4">
              <div className="flex items-center justify-between gap-4 text-sm">
                <span className="text-navy/70">Exam</span>
                <span className="text-right font-semibold text-navy">{board.name}</span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-4 text-sm">
                <span className="text-navy/70">Price per PIN</span>
                <span className="font-amount font-semibold tabular-nums text-navy">{unitLabel}</span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-4 text-sm">
                <span className="text-navy/70">Quantity</span>
                <span className="font-amount font-semibold tabular-nums text-navy">{quantity}</span>
              </div>
              <div className="mt-3 flex items-center justify-between gap-4 border-t border-navy/10 pt-3">
                <span className="text-sm font-semibold text-navy">Total to pay</span>
                <span className="font-amount text-lg font-bold tabular-nums text-navy">{totalLabel}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={openReview}
              className="mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-control bg-brand px-4 text-sm font-bold text-white shadow-[0_8px_20px_rgba(47,47,228,0.24)] transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <LockKeyhole className="size-4" aria-hidden="true" />
              Buy pins
              <span className="border-l border-white/30 pl-2.5 font-amount tabular-nums">{totalLabel}</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </button>
            <p className="mt-2 text-center text-xs leading-5 text-navy/70">
              Confirmed with your {EXAM_PIN_LENGTH}-digit PIN.
            </p>
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <PurchaseWalletCard bonusNote="kept separate and not used for exam PIN orders." />
          <BillHistoryCard
            title="Recent PIN orders"
            service="exam-pins"
            limit={3}
            onRetry={applyRecord}
          />
          <PurchaseHelpCard
            subtitle="We're online 24/7 for failed or delayed PIN orders."
            items={[
              { icon: ReceiptText, label: "PIN and serial shown after payment" },
              { icon: ShieldCheck, label: "Exam and quantity confirmed before payment" },
              { icon: LockKeyhole, label: "Encrypted wallet payment" },
            ]}
          />
        </div>
      </div>

      <Sheet
        open={sheetStep !== "closed"}
        onClose={closeSheet}
        title={sheetTitle}
        onBack={
          sheetStep === "pin"
            ? () => {
                setSheetStep("review");
                setPin("");
                setPinError("");
              }
            : undefined
        }
        backLabel="Back to payment details"
        preventClose={isBuying}
      >
        {sheetStep === "review" && (
          <div>
            <div className="rounded-2xl border border-navy/10 bg-surface p-4 text-center">
              <p className="text-xs font-medium text-navy/70">Amount to pay</p>
              <p className="mt-1 font-amount text-[26px] font-bold tabular-nums text-navy">{totalLabel}</p>
            </div>

            <div className="mt-4">
              <DetailList
                rows={[
                  { label: "Exam", value: board.name },
                  { label: "Quantity", value: String(quantity) },
                  { label: "Price per PIN", value: unitLabel },
                  { label: "Payment method", value: "NGN Wallet" },
                  { label: "Wallet balance", value: formatNaira(balance.toFixed(2)) },
                  {
                    label: "Balance after",
                    value: insufficient
                      ? `${formatNaira(shortfall.toFixed(2))} short`
                      : formatNaira(balanceAfter.toFixed(2)),
                  },
                ]}
              />
            </div>

            <button
              type="button"
              onClick={focusBuy}
              className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Edit details
            </button>

            {insufficient ? (
              <div
                role="alert"
                className="mt-2 rounded-xl border border-danger/25 bg-danger/10 p-3 text-sm text-navy"
              >
                <p className="font-semibold">
                  Add {formatNaira(shortfall.toFixed(2))} to your NGN wallet to buy these PINs.
                </p>
                <p className="mt-0.5 leading-6 text-navy/75">
                  Your current balance is {formatNaira(balance.toFixed(2))}. You have not been charged.
                </p>
                <Link
                  href="/wallet"
                  onClick={() => setSheetStep("closed")}
                  className="mt-2 inline-flex min-h-12 w-full items-center justify-center rounded-control bg-brand px-4 text-sm font-bold text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  Top up NGN wallet (add {formatNaira(shortfall.toFixed(2))})
                </Link>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setPin("");
                  setPinError("");
                  setSheetStep("pin");
                }}
                className="mt-2 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-control bg-brand px-4 text-sm font-bold text-white shadow-[0_8px_20px_rgba(47,47,228,0.24)] transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <ShieldCheck className="size-4" aria-hidden="true" />
                Proceed
              </button>
            )}
            <p className="mt-2 text-center text-xs leading-5 text-navy/70">
              Your PINs appear on screen after payment.
            </p>
          </div>
        )}

        {sheetStep === "pin" && (
          <div>
            <div className="rounded-2xl border border-navy/10 bg-surface px-4 py-3 text-center">
              <p className="text-xs text-navy/70">Paying from NGN Wallet</p>
              <p className="mt-0.5 font-amount text-2xl font-bold tabular-nums text-navy">{totalLabel}</p>
              <p className="mt-0.5 text-xs leading-5 text-navy/70">
                {quantity} × {board.name}
              </p>
            </div>
            <div className="mt-4">
              <PinPad
                value={pin}
                onChange={(next) => {
                  setPin(next);
                  setPinError("");
                }}
                onSubmit={() => void submitPurchase()}
                isSubmitting={isBuying}
                error={pinError}
                locked={lockout.isLocked}
                lockRemainingLabel={lockout.remainingLabel}
                submitLabel="Buy pins"
                submittingLabel="Issuing your PINs…"
                submitAmount={totalLabel}
                length={EXAM_PIN_LENGTH}
              />
            </div>
            <p className="mt-3 text-center text-xs leading-5 text-navy/70">
              Your PINs appear on screen after payment and are saved in your bill history.
            </p>
          </div>
        )}

        {sheetStep === "success" && receipt && (
          <div>
            <div className="flex items-center gap-3 rounded-2xl border border-success/25 bg-success/[0.07] p-3.5">
              <span
                className="grid size-10 shrink-0 place-items-center rounded-full bg-success/20 text-success-strong"
                aria-hidden="true"
              >
                <Check className="size-5" strokeWidth={2.4} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-navy">Payment successful</p>
                <p className="mt-0.5 break-words text-xs leading-5 text-navy/70">
                  {receipt.quantity} × {receipt.boardName} ·{" "}
                  {formatNaira(receipt.totalNgn, { decimals: 0 })}
                </p>
              </div>
            </div>

            <div className="mt-3 flex max-h-[320px] flex-col gap-2.5 overflow-y-auto pr-0.5">
              {receipt.pins.map((item, index) => (
                <div
                  key={`${item.pin}-${index}`}
                  className="rounded-xl border border-navy/10 bg-surface px-3 py-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-navy/70">{receipt.boardName}</p>
                    <p className="text-xs font-semibold text-navy/70">
                      PIN {index + 1} of {receipt.pins.length}
                    </p>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 border-t border-navy/10 pt-1.5">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-navy/70">PIN</p>
                      <p className="break-all font-amount text-sm font-bold tabular-nums text-navy">
                        {item.pin}
                      </p>
                    </div>
                    <CopyValueButton value={item.pin} label={`PIN ${index + 1}`} />
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 border-t border-navy/10 pt-1.5">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-navy/70">Serial</p>
                      <p className="break-all font-amount text-sm font-bold tabular-nums text-navy">
                        {item.serial}
                      </p>
                    </div>
                    <CopyValueButton value={item.serial} label={`serial ${index + 1}`} />
                  </div>
                </div>
              ))}
            </div>

            <p className="mt-3 rounded-xl border border-brand/15 bg-brand/[0.04] px-3 py-2.5 text-xs leading-5 text-navy/75">
              Save your PIN and serial now. They are also saved in your bill history.
            </p>

            <button
              type="button"
              onClick={closeSheet}
              className="mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-control bg-brand px-4 text-sm font-bold text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Done
            </button>
          </div>
        )}
      </Sheet>
    </div>
  );
}
