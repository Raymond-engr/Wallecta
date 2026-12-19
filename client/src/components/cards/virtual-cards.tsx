"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Check,
  ChevronRight,
  Copy,
  CreditCard,
  Eye,
  Loader2,
  LockKeyhole,
  ShieldCheck,
  Snowflake,
  Sun,
} from "lucide-react";
import { Change } from "@/components/app/change";
import { PinPad } from "@/components/app/pin-pad";
import { Sheet } from "@/components/app/sheet";
import { DetailList } from "@/components/bills/detail-list";
import { PurchaseHelpCard } from "@/components/bills/help-card";
import { normaliseApiError } from "@/lib/api-error";
import { cardCurrencySymbol, formatCardMoney, seedVirtualCards } from "@/lib/cards-catalog";
import { useIdempotencyKey } from "@/lib/idempotency";
import { formatNaira } from "@/lib/money";
import { isInvalidPinError, usePinLockout } from "@/lib/pin-lockout";
import { withPin } from "@/lib/pin-vault";
import { card as cardSurface } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { useAppDispatch } from "@/store/hooks";
import {
  servicesApi,
  useFundVirtualCardMutation,
  useGetCardsQuery,
  useLazyGetCardSensitiveQuery,
  useSetCardFrozenMutation,
} from "@/store/api/servicesApi";
import { useGetWalletOverviewQuery, useGetWalletQuery, walletApi } from "@/store/api/walletApi";
import type {
  CardSensitiveDetails,
  VirtualCardActivityStatus,
} from "@/types/api/cards";

const CARD_PIN_LENGTH = 4;

type SheetStep = "closed" | "fund" | "pin" | "reveal";
type PinPurpose = "fund" | "reveal";
type CopyField = "number" | "cvv";
type Feedback = { tone: "success" | "error"; message: string };

const round2 = (value: number) => Math.round(value * 100) / 100;

function sanitizeAmount(value: string): string {
  const cleaned = value.replace(/[^0-9.]/g, "");
  const parts = cleaned.split(".");
  return parts.length > 2 ? `${parts[0]}.${parts.slice(1).join("")}` : cleaned;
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

function CardStatusPill({ frozen }: { frozen: boolean }) {
  return (
    <span
      className={cn(
        "inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold leading-none",
        frozen ? "bg-pending/20 text-navy" : "bg-success/20 text-success-strong",
      )}
    >
      {frozen ? "Frozen" : "Active"}
    </span>
  );
}

function ActivityStatusPill({ status }: { status: VirtualCardActivityStatus }) {
  const declined = status === "DECLINED";
  return (
    <span
      className={cn(
        "mt-0.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold leading-none",
        declined ? "bg-danger/20 text-danger-strong" : "bg-success/20 text-success-strong",
      )}
    >
      {declined ? "Declined" : "Completed"}
    </span>
  );
}

export function VirtualCards() {
  const dispatch = useAppDispatch();
  const { data: cardsRes } = useGetCardsQuery();
  const { data: walletRes } = useGetWalletQuery();
  const { data: overviewRes } = useGetWalletOverviewQuery({ range: 7 });
  const [fundVirtualCard, { isLoading: isFunding }] = useFundVirtualCardMutation();
  const [setCardFrozen, { isLoading: isFreezing }] = useSetCardFrozenMutation();
  const [triggerSensitive, { isFetching: isRevealing }] = useLazyGetCardSensitiveQuery();
  const idempotencyKey = useIdempotencyKey();
  const lockout = usePinLockout();

  const cards = cardsRes?.data ?? seedVirtualCards;
  const [selectedId, setSelectedId] = useState("usd");
  const selectedCard = cards.find((item) => item.id === selectedId) ?? cards[0] ?? seedVirtualCards[0];

  const [fundAmountInput, setFundAmountInput] = useState("20");
  const [fundError, setFundError] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [sheetStep, setSheetStep] = useState<SheetStep>("closed");
  const [pinPurpose, setPinPurpose] = useState<PinPurpose>("fund");
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState("");
  const [revealed, setRevealed] = useState<CardSensitiveDetails | null>(null);
  const [copiedField, setCopiedField] = useState<CopyField | null>(null);
  const [copyError, setCopyError] = useState<CopyField | null>(null);

  const payingRef = useRef(false);
  const revealingRef = useRef(false);
  const copyTimerRef = useRef<number | null>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const frozen = selectedCard.status === "FROZEN";
  const isUsd = selectedCard.currency === "USD";

  const balance = walletRes?.data.availableBalance
    ? Number(walletRes.data.availableBalance)
    : 204678.33;
  const walletLabel = formatNaira(walletRes?.data.availableBalance ?? "204678.33");
  const bonusLabel = formatNaira(walletRes?.data.bonusBalance ?? "1250.00");
  const deposits7d = formatNaira(overviewRes?.data.deposits ?? "175000.00", { decimals: 0 });
  const changeRaw = overviewRes?.data.depositsChangePercent ?? "20%";
  const changeValue = Number.parseFloat(changeRaw.replace(/[^0-9.-]/g, "")) || 20;

  const parsedAmount = Number(fundAmountInput);
  const amountValid = Number.isFinite(parsedAmount) && parsedAmount > 0;
  const amountValue = amountValid ? round2(parsedAmount) : 0;
  const fundNgnValue = amountValid
    ? round2(amountValue * Number(selectedCard.rateNgnPerUnit))
    : 0;
  const payLabel = formatNaira(fundNgnValue.toFixed(2));
  const amountLabel = formatCardMoney(amountValue.toFixed(2), selectedCard.currency);
  const shortfall = Math.max(0, round2(fundNgnValue - balance));
  const insufficient = amountValid && shortfall > 0.005;
  const newBalance = amountValid
    ? round2(Number(selectedCard.balance) + amountValue).toFixed(2)
    : selectedCard.balance;
  const fundHint = !amountValid
    ? "Enter an amount to continue."
    : isUsd
      ? `You pay ${payLabel} from your NGN wallet.`
      : `Moves ${payLabel} from your NGN wallet.`;

  function clearSheet() {
    setSheetStep("closed");
    setPin("");
    setPinError("");
    setFundError("");
    setRevealed(null);
    setCopiedField(null);
    setCopyError(null);
    if (copyTimerRef.current) {
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
  }

  function closeSheet() {
    if (isFunding || isRevealing) return;
    clearSheet();
  }

  function selectCard(cardId: string) {
    if (cardId === selectedId) return;
    const next = cards.find((item) => item.id === cardId);
    setSelectedId(cardId);
    setFundAmountInput(next?.currency === "USD" ? "20" : "10000");
    setFundError("");
    setPin("");
    setPinError("");
    setRevealed(null);
    setFeedback(null);
    idempotencyKey.renew();
  }

  function changeFundAmount(value: string) {
    setFundAmountInput(sanitizeAmount(value));
    setFundError("");
    setPinError("");
    idempotencyKey.renew();
  }

  function selectQuickAmount(amount: string) {
    setFundAmountInput(amount);
    setFundError("");
    setPinError("");
    idempotencyKey.renew();
  }

  function openFund() {
    if (frozen) return;
    setFundAmountInput(isUsd ? "20" : "10000");
    setFundError("");
    setPin("");
    setPinError("");
    setRevealed(null);
    setPinPurpose("fund");
    idempotencyKey.renew();
    setSheetStep("fund");
  }

  function openPin(purpose: PinPurpose) {
    setPinPurpose(purpose);
    setPin("");
    setPinError("");
    setSheetStep("pin");
  }

  function openReveal() {
    setRevealed(null);
    setCopiedField(null);
    setCopyError(null);
    setPin("");
    setPinError("");
    setPinPurpose("reveal");
    setSheetStep("pin");
  }

  function backFromPin() {
    if (pinPurpose === "fund") {
      setPin("");
      setPinError("");
      setSheetStep("fund");
    } else {
      closeSheet();
    }
  }

  function handleInvalidPin(normalised: ReturnType<typeof normaliseApiError>) {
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
    return normalised;
  }

  async function submitPin() {
    if (
      payingRef.current ||
      revealingRef.current ||
      isFunding ||
      isRevealing ||
      lockout.isLocked
    ) {
      return;
    }
    if (pin.length !== CARD_PIN_LENGTH) {
      setPinError(`Enter your ${CARD_PIN_LENGTH}-digit transaction PIN.`);
      return;
    }
    if (pinPurpose === "fund" && insufficient) {
      setPinError("");
      setFundError("Your wallet balance is too low for this top-up. Choose a smaller amount or top up your wallet.");
      setSheetStep("fund");
      return;
    }

    if (pinPurpose === "fund") {
      payingRef.current = true;
      setPinError("");
      try {
        const result = await withPin(pin, () =>
          fundVirtualCard({
            cardId: selectedCard.id,
            amount: amountValue.toFixed(2),
            idempotencyKey: idempotencyKey.get(),
          }).unwrap(),
        );
        lockout.reset();
        idempotencyKey.renew();
        dispatch(
          servicesApi.util.updateQueryData("getCards", undefined, (draft) => {
            const card = draft.data.find((item) => item.id === result.data.card.id);
            if (card) Object.assign(card, result.data.card);
          }),
        );
        dispatch(
          walletApi.util.updateQueryData("getWallet", undefined, (draft) => {
            draft.data.availableBalance = result.data.walletBalanceNgn;
          }),
        );
        setPin("");
        setFundError("");
        setFeedback({
          tone: "success",
          message: `${result.data.card.name} funded with ${formatCardMoney(
            result.data.amount,
            result.data.card.currency,
          )}.`,
        });
        setSheetStep("closed");
        setRevealed(null);
      } catch (error) {
        const normalised = normaliseApiError(
          error,
          "We couldn't fund this card. Check your transaction history before trying again.",
        );
        if (isInvalidPinError(normalised)) {
          handleInvalidPin(normalised);
        } else if (normalised.code === "INSUFFICIENT_FUNDS") {
          setPinError("");
          setFundError(normalised.message);
          setSheetStep("fund");
        } else if (normalised.code === "CARD_FROZEN") {
          setPinError("");
          setSheetStep("closed");
          setFeedback({ tone: "error", message: normalised.message });
        } else {
          setPinError(normalised.message);
        }
      } finally {
        payingRef.current = false;
      }
      return;
    }

    revealingRef.current = true;
    setPinError("");
    try {
      const result = await withPin(pin, () => triggerSensitive(selectedCard.id).unwrap());
      lockout.reset();
      setPin("");
      setRevealed(result.data);
      setSheetStep("reveal");
    } catch (error) {
      const normalised = normaliseApiError(
        error,
        "We couldn't reveal these card details. Try again.",
      );
      if (isInvalidPinError(normalised)) {
        handleInvalidPin(normalised);
      } else {
        setPinError(normalised.message);
      }
    } finally {
      revealingRef.current = false;
    }
  }

  async function toggleFreeze() {
    if (isFreezing) return;
    setFeedback(null);
    try {
      const result = await setCardFrozen({
        cardId: selectedCard.id,
        frozen: !frozen,
      }).unwrap();
      dispatch(
        servicesApi.util.updateQueryData("getCards", undefined, (draft) => {
          const card = draft.data.find((item) => item.id === result.data.id);
          if (card) Object.assign(card, result.data);
        }),
      );
      setFeedback({
        tone: "success",
        message:
          result.data.status === "FROZEN"
            ? `${result.data.name} frozen.`
            : `${result.data.name} unfrozen.`,
      });
    } catch (error) {
      const normalised = normaliseApiError(error, "We couldn't update this card. Try again.");
      setFeedback({ tone: "error", message: normalised.message });
    }
  }

  async function copyField(field: CopyField, value: string) {
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    const success = await writeClipboard(value);
    if (success) {
      setCopiedField(field);
      setCopyError(null);
    } else {
      setCopyError(field);
      setCopiedField(null);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedField(null);
      setCopyError(null);
    }, 2500);
  }

  const sheetTitle =
    sheetStep === "fund"
      ? `Fund ${selectedCard.currency} card`
      : sheetStep === "pin"
        ? "Enter transaction PIN"
        : sheetStep === "reveal"
          ? "Card details"
          : "";

  const copyStatus =
    copiedField === "number"
      ? "Card number copied."
      : copiedField === "cvv"
        ? "CVV copied."
        : copyError
          ? "Couldn't copy automatically. Select the text and copy it."
          : "";

  return (
    <div>
      <h1 className="sr-only">Virtual Cards</h1>

      {feedback && (
        <p
          role={feedback.tone === "error" ? "alert" : "status"}
          className={cn(
            "mb-4 rounded-xl border px-3 py-2.5 text-sm leading-6 text-navy",
            feedback.tone === "error"
              ? "border-danger/25 bg-danger/10"
              : "border-success/30 bg-success/[0.08]",
          )}
        >
          {feedback.message}
        </p>
      )}

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,657fr)_minmax(0,433fr)] xl:gap-6">
        <div className="flex min-w-0 flex-col gap-4">
          <section aria-labelledby="cards-title" className={cn(cardSurface, "p-4 sm:p-5")}>
            <div className="border-b border-navy/10 pb-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 id="cards-title" className="text-base font-bold text-navy sm:text-lg">
                    Your virtual cards
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-navy/70">
                    Fund from your NGN wallet. Spend in USD or NGN.
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand/10 px-2.5 py-1 text-xs font-semibold text-brand">
                  <ShieldCheck className="size-3.5" aria-hidden="true" /> Tier 2
                </span>
              </div>

              <div
                role="tablist"
                aria-label="Choose a virtual card"
                className="mt-3.5 flex gap-1.5 rounded-xl border border-navy/10 bg-surface p-1"
              >
                {cards.map((card) => {
                  const active = card.id === selectedCard.id;
                  const cardFrozen = card.status === "FROZEN";
                  return (
                    <button
                      key={card.id}
                      ref={(element) => {
                        tabRefs.current[card.id] = element;
                      }}
                      type="button"
                      role="tab"
                      id={`cards-tab-${card.id}`}
                      aria-selected={active}
                      aria-controls="cards-stage"
                      tabIndex={active ? 0 : -1}
                      onClick={() => selectCard(card.id)}
                      onKeyDown={(event) => {
                        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
                        event.preventDefault();
                        const order = cards.map((item) => item.id);
                        const currentIndex = order.indexOf(card.id);
                        const nextId =
                          order[
                            (currentIndex + (event.key === "ArrowRight" ? 1 : -1) + order.length) %
                              order.length
                          ];
                        if (!nextId) return;
                        selectCard(nextId);
                        tabRefs.current[nextId]?.focus();
                      }}
                      className={cn(
                        "inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-[9px] px-2 font-menu text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                        active
                          ? "bg-white text-navy shadow-[0_1px_3px_rgba(6,6,74,0.12)]"
                          : "text-navy/65 hover:text-navy",
                      )}
                    >
                      <span
                        className={cn(
                          "size-[7px] shrink-0 rounded-full",
                          cardFrozen ? "bg-[#d28a18]" : "bg-success-strong",
                        )}
                        aria-hidden="true"
                      />
                      {card.currency} card
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              id="cards-stage"
              role="tabpanel"
              aria-labelledby={`cards-tab-${selectedCard.id}`}
              className="mt-4 grid grid-cols-1 items-center gap-5 min-[700px]:grid-cols-[minmax(0,1.18fr)_minmax(210px,0.82fr)]"
            >
              <div
                data-currency={selectedCard.currency.toLowerCase()}
                className={cn(
                  "relative aspect-[1.586] w-full max-w-[420px] overflow-hidden rounded-[18px] p-[18px] text-white shadow-[0_18px_34px_rgba(6,6,74,0.24),inset_0_1px_0_rgba(255,255,255,0.16)] max-[639px]:rounded-2xl max-[639px]:p-[15px] min-[700px]:mx-0 mx-auto",
                  frozen && "is-frozen",
                )}
                style={{
                  backgroundImage: isUsd
                    ? "radial-gradient(120% 150% at 88% 8%, rgba(185, 185, 248, 0.32), transparent 54%), linear-gradient(135deg, #06064a 0%, #1d1d8f 58%, #2f2fe4 100%)"
                    : "radial-gradient(120% 150% at 88% 8%, rgba(255, 255, 255, 0.2), transparent 54%), linear-gradient(135deg, #06064a 0%, #2f2fe4 62%, #6666ee 100%)",
                }}
              >
                <span
                  className="pointer-events-none absolute -right-[72px] -top-[128px] size-[230px] rounded-full border border-white/[0.13]"
                  aria-hidden="true"
                />
                <span
                  className="pointer-events-none absolute -bottom-[118px] -left-[64px] size-[180px] rounded-full border border-white/[0.13]"
                  aria-hidden="true"
                />
                <span
                  className="pointer-events-none absolute -bottom-[70px] -right-[40px] size-[210px] rounded-full blur-[8px]"
                  style={{
                    backgroundImage:
                      "radial-gradient(circle, rgba(185, 185, 248, 0.36), transparent 70%)",
                  }}
                  aria-hidden="true"
                />

                <div className="relative z-[1] flex items-center justify-between gap-2.5">
                  <Image
                    src="/images/brand/wallecta-sidebar-logo.svg"
                    alt=""
                    width={92}
                    height={15}
                    className="h-auto w-[92px] brightness-0 invert opacity-95"
                  />
                  <span className="text-base font-extrabold italic tracking-[0.02em]">VISA</span>
                </div>

                <div className="relative z-[1] mt-[18px] flex items-center gap-2.5 max-[639px]:mt-[15px]">
                  <span className="relative h-[26px] w-[34px] rounded-md bg-gradient-to-br from-[#f8de8b] to-[#c79a2f] shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]">
                    <span className="absolute inset-x-[7px] inset-y-[5px] rounded-[3px] border border-navy/25" />
                    <span className="absolute bottom-[5px] left-1/2 top-[5px] w-px bg-navy/20" />
                  </span>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.7}
                    strokeLinecap="round"
                    className="size-5 text-white/80"
                    aria-hidden="true"
                  >
                    <path d="M6 9a6 6 0 0 1 0 6" />
                    <path d="M9.5 6.5a10 10 0 0 1 0 11" />
                    <path d="M13 4a14 14 0 0 1 0 16" />
                  </svg>
                </div>

                <p
                  className={cn(
                    "relative z-[1] mt-5 whitespace-nowrap font-amount text-[clamp(15px,2.1vw,19px)] font-semibold tracking-[0.12em] tabular-nums max-[639px]:mt-[17px] max-[639px]:tracking-[0.1em]",
                    frozen && "opacity-[0.68]",
                  )}
                >
                  •••• •••• •••• {selectedCard.last4}
                </p>

                <div
                  className={cn(
                    "absolute inset-x-[18px] bottom-4 z-[1] flex items-end gap-5 max-[639px]:inset-x-[15px] max-[639px]:bottom-3.5 max-[639px]:gap-3.5",
                    frozen && "opacity-[0.68]",
                  )}
                >
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-[7px] font-bold uppercase tracking-[0.12em] text-white/[0.56]">
                      Card holder
                    </span>
                    <span className="whitespace-nowrap font-amount text-[10px] font-bold tracking-[0.06em]">
                      {selectedCard.holder}
                    </span>
                  </div>
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-[7px] font-bold uppercase tracking-[0.12em] text-white/[0.56]">
                      Expires
                    </span>
                    <span className="whitespace-nowrap font-amount text-[10px] font-bold tracking-[0.06em]">
                      {selectedCard.expiry}
                    </span>
                  </div>
                  <span className="ml-auto rounded-full border border-white/[0.28] px-[7px] py-[3px] text-[8px] font-bold tracking-[0.14em]">
                    {selectedCard.currency}
                  </span>
                </div>

                {frozen && (
                  <div className="absolute inset-0 z-[2] flex items-center justify-center gap-1.5 rounded-[inherit] bg-navy/[0.38] text-xs font-bold tracking-[0.04em] backdrop-blur-[1.5px]">
                    <Snowflake className="size-4" aria-hidden="true" /> Frozen
                  </div>
                )}
              </div>

              <div className="min-w-0">
                <p className="text-xs font-bold text-navy/70">{selectedCard.name}</p>
                <p className="mt-0.5 font-amount text-[27px] font-bold leading-[1.1] tracking-[-0.01em] tabular-nums text-navy">
                  {formatCardMoney(selectedCard.balance, selectedCard.currency)}
                </p>
                <div className="mt-1.5 flex items-center gap-2">
                  <CardStatusPill frozen={frozen} />
                  <span className="font-amount text-[10px] font-semibold text-navy/60">
                    •••• {selectedCard.last4}
                  </span>
                </div>

                <dl className="mt-3.5 grid grid-cols-2 gap-2.5 border-t border-navy/10 pt-3">
                  <div className="min-w-0">
                    <dt className="text-[11px] font-semibold leading-4 text-navy/70">Currency</dt>
                    <dd className="mt-0.5 text-xs font-bold leading-4 text-navy">
                      {selectedCard.currency}
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-[11px] font-semibold leading-4 text-navy/70">
                      Funding rate
                    </dt>
                    <dd className="mt-0.5 text-xs font-bold leading-4 text-navy">
                      {selectedCard.rateLabel}
                    </dd>
                  </div>
                </dl>

                <div className="mt-3.5 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={openFund}
                    disabled={frozen}
                    className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-control bg-brand px-4 text-xs font-semibold text-white shadow-[0_8px_20px_rgba(47,47,228,0.24)] transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
                  >
                    <ShieldCheck className="size-4" aria-hidden="true" /> Fund card
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => void toggleFreeze()}
                      disabled={isFreezing}
                      className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-control border border-brand/25 bg-white px-2 text-[11px] font-semibold text-brand transition-colors hover:bg-brand/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isFreezing ? (
                        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                      ) : frozen ? (
                        <Sun className="size-4" aria-hidden="true" />
                      ) : (
                        <Snowflake className="size-4" aria-hidden="true" />
                      )}
                      <span>{frozen ? "Unfreeze card" : "Freeze card"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={openReveal}
                      disabled={isRevealing}
                      className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-control border border-brand/25 bg-white px-2 text-[11px] font-semibold text-brand transition-colors hover:bg-brand/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Eye className="size-4" aria-hidden="true" /> <span>Show details</span>
                    </button>
                  </div>
                </div>

                <p className="mt-2.5 flex items-start gap-1.5 text-xs leading-[1.45] text-navy/70">
                  {frozen ? (
                    <Snowflake className="mt-0.5 size-3.5 shrink-0 text-brand" aria-hidden="true" />
                  ) : (
                    <LockKeyhole className="mt-0.5 size-3.5 shrink-0 text-brand" aria-hidden="true" />
                  )}
                  <span>
                    {frozen
                      ? "Unfreeze this card to fund it."
                      : "Details require your PIN every time."}
                  </span>
                </p>

                {frozen && selectedCard.freezeReason && (
                  <div
                    role="status"
                    className="mt-2.5 flex items-start gap-1.5 rounded-[10px] bg-[rgba(210,138,24,0.14)] px-2.5 py-2 text-[11px] font-semibold leading-[1.45] text-[#7a4a00]"
                  >
                    <Snowflake className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    <span>{selectedCard.freezeReason}</span>
                  </div>
                )}
              </div>
            </div>
          </section>

          <section aria-labelledby="ledger-title" className={cn(cardSurface, "p-4")}>
            <div className="flex items-center justify-between gap-2">
              <h2 id="ledger-title" className="text-sm font-bold text-navy">
                {selectedCard.currency} card activity
              </h2>
              <Link
                href="/transactions"
                className="inline-flex min-h-11 items-center gap-0.5 text-xs font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                See all <ChevronRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>

            <ul className="mt-1.5">
              {selectedCard.ledger.map((item, index) => {
                const credit = item.direction === "CREDIT";
                return (
                  <li
                    key={item.id}
                    className={cn(
                      "flex items-center gap-2.5 py-2.5",
                      index > 0 && "border-t border-navy/10",
                    )}
                  >
                    <span
                      className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-brand/[0.08] text-brand"
                      aria-hidden="true"
                    >
                      <CreditCard className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold leading-4 text-navy">
                        {item.merchant}
                      </p>
                      <p className="truncate text-xs leading-4 text-navy/70">{item.meta}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p
                        className={cn(
                          "font-amount text-xs font-bold tabular-nums",
                          credit ? "text-success-strong" : "text-navy",
                        )}
                      >
                        {credit ? "+" : "-"}
                        {formatCardMoney(item.amount, selectedCard.currency)}
                      </p>
                      <ActivityStatusPill status={item.status} />
                    </div>
                  </li>
                );
              })}
            </ul>
            {selectedCard.ledger.length === 0 && (
              <p className="mt-3 text-sm leading-6 text-navy/70">No card activity yet.</p>
            )}
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <section
            aria-label="NGN Wallet summary"
            className={cn(cardSurface, "relative overflow-hidden bg-surface px-5 pb-[66px] pt-4")}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <h2 className="text-sm font-bold text-navy">NGN Wallet</h2>
                <span className="size-4 rounded-full bg-brand/15" aria-hidden="true" />
              </div>
              <Link
                href="/wallet"
                className="inline-flex min-h-11 items-center gap-0.5 rounded-full bg-white px-2.5 text-xs font-semibold text-brand shadow-[0_1px_2px_rgba(6,6,74,0.08)] transition-colors hover:bg-brand/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                Fund <ChevronRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-2.5 flex items-start justify-between gap-2.5">
              <Link
                href="/wallet"
                aria-label={`View NGN wallet, available balance ${walletLabel}`}
                className="inline-flex min-h-11 items-center font-amount text-2xl font-bold leading-tight tabular-nums text-navy hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                {walletLabel}
              </Link>
              <div className="text-right text-xs leading-5 text-navy/70">
                <Change
                  value={changeValue}
                  className="justify-end text-xs font-bold leading-[18px] text-success-strong"
                />
                <span>vs. last week</span>
              </div>
            </div>

            <dl className="relative z-10 mt-3.5 grid grid-cols-3 border-t border-navy/10 pt-3">
              <div className="min-w-0 pr-2">
                <dt className="truncate text-[11px] font-semibold leading-4 text-navy/70">
                  Bonus Balance
                </dt>
                <dd className="mt-0.5 truncate font-amount text-xs font-bold tabular-nums text-brand sm:text-sm">
                  {bonusLabel}
                </dd>
              </div>
              <div className="min-w-0 border-l border-navy/10 px-2.5">
                <dt className="truncate text-[11px] font-semibold leading-4 text-navy/70">
                  7d Deposits
                </dt>
                <dd className="mt-0.5 truncate font-amount text-xs font-bold tabular-nums text-navy sm:text-sm">
                  {deposits7d}
                </dd>
              </div>
              <div className="min-w-0 border-l border-navy/10 pl-2.5">
                <dt className="truncate text-[11px] font-semibold leading-4 text-navy/70">
                  7d Card spend
                </dt>
                <dd className="mt-0.5 truncate font-amount text-xs font-bold tabular-nums text-navy sm:text-sm">
                  {formatCardMoney("126.40", "USD")}
                </dd>
              </div>
            </dl>

            <Image
              src="/images/crypto/portfolio-wave.svg"
              alt=""
              width={808}
              height={76}
              className="pointer-events-none absolute bottom-0 left-[-45%] h-16 w-[190%] max-w-none opacity-90"
            />
          </section>

          <section aria-labelledby="rules-title" className={cn(cardSurface, "p-4")}>
            <div className="flex items-center justify-between gap-2">
              <h2 id="rules-title" className="text-sm font-bold text-navy">
                Card rules
              </h2>
              <span className="rounded-full bg-brand/[0.08] px-2.5 py-1 text-xs font-semibold text-brand">
                Sample
              </span>
            </div>
            <ul className="mt-2.5 flex flex-col gap-2">
              {[
                { icon: ShieldCheck, label: "Tier 2 account required" },
                { icon: CreditCard, label: "Fund from your NGN wallet" },
                { icon: LockKeyhole, label: "PIN required to reveal details" },
                { icon: Snowflake, label: "Auto-freezes after 3 low-balance declines" },
              ].map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-center gap-2 text-xs font-medium text-navy/75">
                  <Icon className="size-4 shrink-0 text-brand" aria-hidden="true" />
                  {label}
                </li>
              ))}
            </ul>
          </section>

          <PurchaseHelpCard
            subtitle="Support is available 24/7."
            items={[
              { icon: CreditCard, label: "USD and NGN cards" },
              { icon: ShieldCheck, label: "3DS codes appear when needed" },
              { icon: LockKeyhole, label: "Encrypted wallet funding" },
            ]}
          />
        </div>
      </div>

      <Sheet
        open={sheetStep !== "closed"}
        onClose={closeSheet}
        title={sheetTitle}
        onBack={sheetStep === "pin" ? backFromPin : undefined}
        backLabel={pinPurpose === "fund" ? "Back to funding details" : "Close"}
        preventClose={isFunding || isRevealing}
      >
        {sheetStep === "fund" && (
          <div>
            <p className="text-sm leading-6 text-navy/70">
              Move money from your NGN wallet to{" "}
              <strong className="font-semibold text-navy">{selectedCard.name}</strong>.
            </p>

            <div className="mt-4">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="card-fund-amount"
                  className="text-sm font-semibold text-navy"
                >
                  Amount to add
                </label>
                <span className="font-amount text-xs tabular-nums text-navy/70">
                  {selectedCard.rateLabel}
                </span>
              </div>

              <div
                role="group"
                aria-label="Quick top-up amounts"
                className="mt-2.5 grid grid-cols-2 gap-2 min-[480px]:grid-cols-4"
              >
                {selectedCard.quickAmounts.map((amount) => {
                  const active = Number(amount) === amountValue;
                  return (
                    <button
                      key={amount}
                      type="button"
                      onClick={() => selectQuickAmount(amount)}
                      aria-pressed={active}
                      className={cn(
                        "min-h-11 rounded-xl border px-2 font-amount text-xs font-bold tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                        active
                          ? "border-brand bg-brand/[0.08] text-brand shadow-[inset_0_0_0_1px_rgba(47,47,228,0.6)]"
                          : "border-navy/15 bg-surface text-navy hover:border-brand/35",
                      )}
                    >
                      {formatCardMoney(amount, selectedCard.currency, { decimals: 0 })}
                    </button>
                  );
                })}
              </div>

              <div className="mt-2 flex h-11 items-center rounded-control border border-navy/15 bg-canvas transition-colors focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
                <span className="pl-3 pr-1.5 font-amount text-[15px] font-bold text-navy/50">
                  {cardCurrencySymbol(selectedCard.currency)}
                </span>
                <input
                  id="card-fund-amount"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  aria-invalid={!amountValid}
                  aria-describedby={
                    insufficient ? "card-fund-hint card-funds-alert" : "card-fund-hint"
                  }
                  value={fundAmountInput}
                  onChange={(event) => changeFundAmount(event.target.value)}
                  className="h-full min-w-0 flex-1 bg-transparent px-1.5 font-amount text-base font-bold tracking-[0.02em] text-navy outline-none placeholder:text-navy/40"
                />
              </div>
              <p id="card-fund-hint" className="mt-1.5 text-xs leading-5 text-navy/70">
                {fundHint}
              </p>
            </div>

            <div className="mt-4">
              <DetailList
                rows={[
                  { label: "Rate", value: selectedCard.rateLabel },
                  { label: "You pay", value: payLabel },
                  {
                    label: "New card balance",
                    value: formatCardMoney(newBalance, selectedCard.currency),
                  },
                  { label: "Payment method", value: `NGN Wallet · ${walletLabel}` },
                ]}
              />
            </div>

            {insufficient && (
              <div
                id="card-funds-alert"
                role="alert"
                className="mt-3 flex items-start gap-2 rounded-xl border border-danger/25 bg-danger/10 p-3 text-xs leading-5 text-navy"
              >
                <CreditCard className="mt-0.5 size-4 shrink-0 text-danger-strong" aria-hidden="true" />
                <span>
                  Insufficient wallet balance. Add{" "}
                  <strong className="font-semibold">{formatNaira(shortfall.toFixed(2))}</strong> or
                  choose a smaller amount.{" "}
                  <Link
                    href="/wallet"
                    onClick={closeSheet}
                    className="font-semibold text-brand underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    Fund wallet
                  </Link>
                </span>
              </div>
            )}

            {fundError && (
              <p
                role="alert"
                className="mt-3 rounded-xl border border-danger/25 bg-danger/10 px-3 py-2.5 text-xs font-semibold leading-5 text-danger-strong"
              >
                {fundError}
              </p>
            )}

            <button
              type="button"
              onClick={() => openPin("fund")}
              disabled={!amountValid || insufficient}
              className="mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-control bg-brand px-4 text-sm font-bold text-white shadow-[0_8px_20px_rgba(47,47,228,0.24)] transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
            >
              Continue to PIN
            </button>
            <p className="mt-2 text-center text-xs leading-5 text-navy/70">
              Your NGN wallet is debited after PIN confirmation.
            </p>
          </div>
        )}

        {sheetStep === "pin" && (
          <div>
            <p className="text-sm leading-6 text-navy/70">
              {pinPurpose === "fund" ? (
                <>
                  Fund <strong className="font-semibold text-navy">{selectedCard.name}</strong> with{" "}
                  <strong className="font-amount font-semibold tabular-nums text-navy">
                    {amountLabel}
                  </strong>
                  .
                  <br />
                  {payLabel} comes from your NGN wallet.
                </>
              ) : (
                <>
                  Enter your PIN to reveal{" "}
                  <strong className="font-semibold text-navy">{selectedCard.name}</strong> details.
                  <br />
                  You will be asked again next time.
                </>
              )}
            </p>

            <div className="mt-4">
              <PinPad
                value={pin}
                onChange={(next) => {
                  setPin(next);
                  setPinError("");
                }}
                onSubmit={() => void submitPin()}
                isSubmitting={isFunding || isRevealing}
                error={pinError}
                locked={lockout.isLocked}
                lockRemainingLabel={lockout.remainingLabel}
                submitLabel={pinPurpose === "fund" ? "Confirm top-up" : "Reveal details"}
                submittingLabel={pinPurpose === "fund" ? "Funding card…" : "Revealing details…"}
                length={CARD_PIN_LENGTH}
              />
            </div>
            <p className="mt-3 text-center text-xs leading-5 text-navy/70">
              {pinPurpose === "fund"
                ? "Card funding is deducted from your NGN wallet."
                : "Details require a fresh PIN every time."}
            </p>
          </div>
        )}

        {sheetStep === "reveal" && revealed && (
          <div>
            <div className="rounded-[14px] border border-navy/10 bg-surface p-3.5">
              <div className="flex items-center justify-between gap-2.5">
                <span className="text-xs font-bold text-navy">{selectedCard.name}</span>
                <CardStatusPill frozen={frozen} />
              </div>

              <div className="mt-3">
                <span className="block text-[9px] font-bold uppercase tracking-[0.08em] text-navy/50">
                  Card number
                </span>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span className="font-amount text-base font-bold tracking-[0.07em] tabular-nums text-navy">
                    {revealed.number}
                  </span>
                  <button
                    type="button"
                    onClick={() => void copyField("number", revealed.number)}
                    aria-label="Copy card number"
                    className={cn(
                      "inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                      copiedField === "number"
                        ? "border-brand/30 bg-brand/[0.06] text-brand"
                        : "border-brand/20 bg-white text-brand hover:bg-brand/[0.06]",
                    )}
                  >
                    {copiedField === "number" ? (
                      <Check className="size-3.5" aria-hidden="true" />
                    ) : (
                      <Copy className="size-3.5" aria-hidden="true" />
                    )}
                    <span>{copiedField === "number" ? "Copied" : "Copy"}</span>
                  </button>
                </div>
              </div>

              <div className="mt-2 grid grid-cols-2 gap-3">
                <div>
                  <span className="block text-[9px] font-bold uppercase tracking-[0.08em] text-navy/50">
                    Expiry
                  </span>
                  <span className="mt-1 block font-amount text-[13px] font-bold tabular-nums text-navy">
                    {revealed.expiry}
                  </span>
                </div>
                <div>
                  <span className="block text-[9px] font-bold uppercase tracking-[0.08em] text-navy/50">
                    CVV
                  </span>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="font-amount text-[13px] font-bold tabular-nums text-navy">
                      {revealed.cvv}
                    </span>
                    <button
                      type="button"
                      onClick={() => void copyField("cvv", revealed.cvv)}
                      aria-label="Copy CVV"
                      className={cn(
                        "inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                        copiedField === "cvv"
                          ? "border-brand/30 bg-brand/[0.06] text-brand"
                          : "border-brand/20 bg-white text-brand hover:bg-brand/[0.06]",
                      )}
                    >
                      {copiedField === "cvv" ? (
                        <Check className="size-3.5" aria-hidden="true" />
                      ) : (
                        <Copy className="size-3.5" aria-hidden="true" />
                      )}
                      <span>{copiedField === "cvv" ? "Copied" : "Copy"}</span>
                    </button>
                  </div>
                </div>
              </div>

              <p className="mt-3 border-t border-navy/10 pt-3 text-[10px] text-navy/70">
                Card holder{" "}
                <strong className="ml-1 text-[11px] tracking-[0.04em] text-navy">
                  {revealed.holder}
                </strong>
              </p>

              <p role="status" aria-live="polite" className="mt-2 min-h-4 text-xs text-navy/70">
                {copyStatus}
              </p>
            </div>

            <div
              role="note"
              className="mt-3 flex items-start gap-2 rounded-xl bg-[rgba(210,138,24,0.14)] p-3 text-xs leading-5 text-[#7a4a00]"
            >
              <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>Keep these details private. Do not share your CVV or PIN.</span>
            </div>

            <button
              type="button"
              onClick={closeSheet}
              className="mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-control bg-brand px-4 text-sm font-bold text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Hide details
            </button>
            <p className="mt-2 text-center text-xs leading-5 text-navy/70">
              Details hide when you close this sheet. Your PIN is required next time.
            </p>
          </div>
        )}
      </Sheet>
    </div>
  );
}
