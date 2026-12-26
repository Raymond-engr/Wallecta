"use client";

import { useRef, useState } from "react";
import {
  ArrowRight,
  Building2,
  Check,
  ChevronDown,
  Copy,
  Delete,
  Download,
  LockKeyhole,
  Send,
  Upload,
  UserCheck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { FieldError } from "@/components/ui/field-error";
import { normaliseApiError } from "@/lib/api-error";
import { useIdempotencyKey } from "@/lib/idempotency";
import { formatNaira } from "@/lib/money";
import { withPin } from "@/lib/pin-vault";
import { card, control } from "@/lib/styles";
import { cn } from "@/lib/utils";
import {
  fundWalletSchema,
  nigerianBanks,
  p2pTransferSchema,
  withdrawWalletSchema,
} from "@/lib/validations/wallet";
import {
  useFundWalletMutation,
  useGetVirtualAccountQuery,
  useLookupUserQuery,
  useResolveBankAccountQuery,
  useSendP2pMutation,
  useWithdrawMutation,
} from "@/store/api/walletApi";
import { useAppSelector } from "@/store/hooks";

type WalletTab = "fund" | "withdraw" | "p2p";
type SheetStep = "closed" | "confirm" | "pin";

const quickAmounts = ["5000", "10000", "25000", "50000"];

export function WalletPanel() {
  const [tab, setTab] = useState<WalletTab>("fund");
  const featureFlags = useAppSelector((s) => s.auth.featureFlags);
  const showVirtualAccount = featureFlags.FEATURE_DEDICATED_VIRTUAL_ACCOUNTS !== false;

  const idempotencyKey = useIdempotencyKey();

  // Fund state
  const [fundAmount, setFundAmount] = useState("10000");
  const [copiedAcct, setCopiedAcct] = useState(false);

  // Withdraw state
  const [bankCode, setBankCode] = useState<string>(nigerianBanks[0].code);
  const [accountNumber, setAccountNumber] = useState("");
  const [withdrawAmount, setWithdrawAmount] = useState("10000");

  // P2P state
  const [recipient, setRecipient] = useState("");
  const [p2pAmount, setP2pAmount] = useState("5000");
  const [p2pNote, setP2pNote] = useState("");

  // Errors & PIN sheet
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sheetStep, setSheetStep] = useState<SheetStep>("closed");
  const [pinDigits, setPinDigits] = useState(["", "", "", ""]);
  const [pinError, setPinError] = useState("");
  const pinRefs = useRef<(HTMLInputElement | null)[]>([]);

  const { data: virtualAcctRes } = useGetVirtualAccountQuery(undefined, {
    skip: !showVirtualAccount,
  });

  const validNuban = /^\d{10}$/.test(accountNumber.trim());
  const { data: resolvedBankRes, isFetching: resolvingBank } = useResolveBankAccountQuery(
    { bankCode, accountNumber: accountNumber.trim() },
    { skip: !bankCode || !validNuban },
  );

  const trimmedRecipient = recipient.trim();
  const validRecipientQuery =
    trimmedRecipient.length >= 3 &&
    (/^@?[a-z0-9]{3,20}$/i.test(trimmedRecipient) ||
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedRecipient));

  const { data: lookupUserRes, isFetching: lookingUpUser } = useLookupUserQuery(
    trimmedRecipient,
    { skip: !validRecipientQuery },
  );

  const [fundWallet, { isLoading: funding }] = useFundWalletMutation();
  const [withdraw, { isLoading: withdrawing }] = useWithdrawMutation();
  const [sendP2p, { isLoading: sendingP2p }] = useSendP2pMutation();

  const isSubmitting = withdrawing || sendingP2p;

  const clearError = (field: string) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const switchTab = (next: WalletTab) => {
    setTab(next);
    setErrors({});
    idempotencyKey.renew();
  };

  // Paystack fee: 1.5% capped at ₦2,000
  const fundNum = Number(fundAmount) || 0;
  const fundFee = Math.min(fundNum * 0.015, 2000);
  const fundNet = Math.max(0, fundNum - fundFee);

  // Withdrawal fee: flat ₦50
  const withdrawNum = Number(withdrawAmount) || 0;
  const withdrawFee = 50;
  const withdrawTotalDebit = withdrawNum + withdrawFee;

  const handleCopyAccount = async (acct: string) => {
    try {
      await navigator.clipboard.writeText(acct);
      setCopiedAcct(true);
      toast.success("Account number copied");
      setTimeout(() => setCopiedAcct(false), 1800);
    } catch {
      toast.error("Unable to copy account number");
    }
  };

  const handleFundSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = fundWalletSchema.safeParse({ amountNgn: fundAmount });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const key = String(issue.path[0] ?? "amountNgn");
        nextErrors[key] = issue.message;
      });
      setErrors(nextErrors);
      return;
    }

    try {
      const res = await fundWallet({
        amount: Number(parsed.data.amountNgn).toFixed(2),
        idempotencyKey: idempotencyKey.get(),
      }).unwrap();
      toast.success(res.message);
      idempotencyKey.renew();
    } catch (err) {
      const apiErr = normaliseApiError(err);
      if (apiErr.code === "DUPLICATE_IDEMPOTENCY") {
        toast.success("Deposit already processed.");
        return;
      }
      toast.error(apiErr.message);
    }
  };

  const handleOpenWithdrawConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = withdrawWalletSchema.safeParse({
      bankCode,
      accountNumber,
      amountNgn: withdrawAmount,
    });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const key = String(issue.path[0] ?? "amountNgn");
        nextErrors[key] = issue.message;
      });
      setErrors(nextErrors);
      return;
    }
    if (!resolvedBankRes?.data.accountName) {
      setErrors({ accountNumber: "Wait for account name resolution to complete" });
      return;
    }
    setPinDigits(["", "", "", ""]);
    setPinError("");
    setSheetStep("confirm");
  };

  const handleOpenP2pConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = p2pTransferSchema.safeParse({
      recipient,
      amountNgn: p2pAmount,
      note: p2pNote || undefined,
    });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const key = String(issue.path[0] ?? "recipient");
        nextErrors[key] = issue.message;
      });
      setErrors(nextErrors);
      return;
    }
    if (!lookupUserRes?.data.fullName) {
      setErrors({ recipient: "Wait for recipient lookup to complete" });
      return;
    }
    setPinDigits(["", "", "", ""]);
    setPinError("");
    setSheetStep("confirm");
  };

  const handlePinChange = (idx: number, raw: string) => {
    const digit = raw.replace(/\D/g, "").slice(-1);
    const next = [...pinDigits];
    next[idx] = digit;
    setPinDigits(next);
    setPinError("");
    if (digit && idx < 3) {
      pinRefs.current[idx + 1]?.focus();
    }
  };

  const handlePinKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !pinDigits[idx] && idx > 0) {
      pinRefs.current[idx - 1]?.focus();
    }
  };

  const pressNumpad = (key: string) => {
    setPinError("");
    if (key === "clear") {
      setPinDigits(["", "", "", ""]);
      return;
    }
    if (key === "back") {
      const lastFilled = pinDigits.findLastIndex((d) => d !== "");
      if (lastFilled >= 0) {
        const next = [...pinDigits];
        next[lastFilled] = "";
        setPinDigits(next);
      }
      return;
    }
    const firstEmpty = pinDigits.findIndex((d) => d === "");
    if (firstEmpty >= 0) {
      const next = [...pinDigits];
      next[firstEmpty] = key;
      setPinDigits(next);
    }
  };

  const handleConfirmPinSubmit = async () => {
    const pin = pinDigits.join("");
    if (pin.length < 4) {
      setPinError("Enter your 4-digit transaction PIN");
      return;
    }

    try {
      if (tab === "withdraw") {
        const res = await withPin(pin, () =>
          withdraw({
            amount: Number(withdrawAmount).toFixed(2),
            bankCode,
            accountNumber: accountNumber.trim(),
            idempotencyKey: idempotencyKey.get(),
          }).unwrap(),
        );
        if (res.data.status === "PENDING_MANUAL_PAYOUT") {
          toast.success("Withdrawal submitted (pending approval)");
        } else {
          toast.success(res.message);
        }
      } else {
        const res = await withPin(pin, () =>
          sendP2p({
            recipient: trimmedRecipient,
            amount: Number(p2pAmount).toFixed(2),
            note: p2pNote.trim() || undefined,
            idempotencyKey: idempotencyKey.get(),
          }).unwrap(),
        );
        toast.success(res.message);
      }
      idempotencyKey.renew();
      setSheetStep("closed");
      setPinDigits(["", "", "", ""]);
    } catch (err) {
      const apiErr = normaliseApiError(err);
      setPinDigits(["", "", "", ""]);
      if (apiErr.code === "DUPLICATE_IDEMPOTENCY") {
        toast.success("Already processed.");
        setSheetStep("closed");
        return;
      }
      if (apiErr.code === "INVALID_PIN") {
        setPinError(
          `Wrong PIN.${apiErr.remainingAttempts !== undefined ? ` ${apiErr.remainingAttempts} attempts left.` : ""}`,
        );
        return;
      }
      if (apiErr.code === "PIN_LOCKED") {
        setPinError("PIN locked for 30 minutes due to multiple failed attempts.");
        return;
      }
      toast.error(apiErr.message);
    }
  };

  const selectedBankName =
    nigerianBanks.find((b) => b.code === bankCode)?.name ?? "Nigerian Bank";

  return (
    <>
      <section aria-labelledby="wallet-panel-heading" className={cn(card, "p-4 sm:p-6")}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 id="wallet-panel-heading" className="text-lg font-bold text-navy sm:text-xl">
              NGN Wallet
            </h1>
            <p className="mt-0.5 text-xs text-navy/70">
              Fund your wallet, withdraw to a Nigerian bank, or send free P2P transfers.
            </p>
          </div>
        </div>

        {/* Recessed Segmented Selector */}
        <div
          role="tablist"
          aria-label="Wallet action"
          className="mt-4 grid grid-cols-3 gap-1 rounded-2xl bg-surface p-1"
        >
          {[
            { id: "fund" as const, label: "Fund", icon: Download },
            { id: "withdraw" as const, label: "Withdraw", icon: Upload },
            { id: "p2p" as const, label: "Send P2P", icon: Send },
          ].map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => switchTab(id)}
                className={cn(
                  "flex h-10 items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition-all",
                  active
                    ? "bg-canvas text-navy shadow-xs"
                    : "text-navy/65 hover:text-navy",
                )}
              >
                <Icon className="size-3.5" aria-hidden />
                {label}
              </button>
            );
          })}
        </div>

        {/* FUND TAB */}
        {tab === "fund" && (
          <div className="mt-5 space-y-5">
            {showVirtualAccount && virtualAcctRes?.data && (
              <div className="rounded-2xl border border-brand/20 bg-surface p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="grid size-8 place-items-center rounded-full bg-brand/10 text-brand">
                      <Building2 className="size-4" aria-hidden />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-navy">Dedicated Virtual Account</p>
                      <p className="text-xs text-navy/65">
                        {virtualAcctRes.data.bankName} · Flat{" "}
                        {formatNaira(virtualAcctRes.data.feeNgn, { decimals: 0 })} fee
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyAccount(virtualAcctRes.data.accountNumber)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-canvas px-3 text-xs font-semibold text-brand shadow-2xs hover:bg-brand/10"
                  >
                    {copiedAcct ? (
                      <>
                        <Check className="size-3.5" aria-hidden /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="size-3.5" aria-hidden /> Copy
                      </>
                    )}
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2 border-t border-navy/10 pt-3">
                  <p className="font-amount text-xl font-bold tracking-wider tabular-nums text-navy">
                    {virtualAcctRes.data.accountNumber}
                  </p>
                  <p className="text-xs font-medium text-navy/75">
                    {virtualAcctRes.data.accountName}
                  </p>
                </div>
              </div>
            )}

            <form onSubmit={handleFundSubmit} className="space-y-4">
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label htmlFor="fund-amount" className="text-xs font-semibold text-navy">
                    Paystack Checkout Amount (NGN)
                  </label>
                  <span className="text-xs text-navy/65">1.5% fee, capped at ₦2,000</span>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {quickAmounts.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setFundAmount(preset);
                        clearError("amountNgn");
                        idempotencyKey.renew();
                      }}
                      className={cn(
                        "h-10 rounded-xl border font-amount text-xs font-bold tabular-nums transition-colors",
                        fundAmount === preset
                          ? "border-brand bg-brand/10 text-brand"
                          : "border-navy/10 bg-surface text-navy hover:border-brand/30",
                      )}
                    >
                      {formatNaira(preset, { decimals: 0 })}
                    </button>
                  ))}
                </div>

                <div className={cn(control, "mt-2.5 flex items-center gap-2 px-3")}>
                  <span className="font-amount text-sm font-bold text-navy/65">₦</span>
                  <input
                    id="fund-amount"
                    type="number"
                    inputMode="numeric"
                    value={fundAmount}
                    onChange={(e) => {
                      setFundAmount(e.target.value);
                      clearError("amountNgn");
                      idempotencyKey.renew();
                    }}
                    placeholder="Enter deposit amount"
                    className="w-full min-w-0 bg-transparent font-amount text-sm font-bold text-navy outline-none placeholder:font-sans placeholder:text-xs placeholder:font-normal placeholder:text-navy/60"
                  />
                </div>
                <FieldError id="fund-amount-error" message={errors.amountNgn} className="mt-1 text-xs" />
              </div>

              <div className="space-y-1.5 rounded-2xl bg-surface p-3.5 text-xs">
                <div className="flex items-center justify-between text-navy/70">
                  <span>Paystack Fee (1.5%, max ₦2,000)</span>
                  <span className="font-amount font-semibold tabular-nums text-navy">
                    {formatNaira(fundFee.toFixed(2))}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-navy/10 pt-1.5 font-semibold text-navy">
                  <span>Net Wallet Credit</span>
                  <span className="font-amount text-sm font-bold tabular-nums text-success-strong">
                    {formatNaira(fundNet.toFixed(2))}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={funding}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand text-sm font-bold text-white shadow-[0_8px_20px_rgba(47,47,228,0.24)] transition-colors hover:bg-brand-hover disabled:opacity-60"
              >
                {funding ? "Processing..." : `Fund ${formatNaira(fundNet.toFixed(2))}`}
                <ArrowRight className="size-4" aria-hidden />
              </button>
            </form>
          </div>
        )}

        {/* WITHDRAW TAB */}
        {tab === "withdraw" && (
          <form onSubmit={handleOpenWithdrawConfirm} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="withdraw-bank" className="mb-1.5 block text-xs font-semibold text-navy">
                  Destination Bank
                </label>
                <div className="relative">
                  <select
                    id="withdraw-bank"
                    value={bankCode}
                    onChange={(e) => {
                      setBankCode(e.target.value);
                      clearError("bankCode");
                      idempotencyKey.renew();
                    }}
                    className={cn(control, "w-full appearance-none pl-3 pr-8 font-medium")}
                  >
                    {nigerianBanks.map((b) => (
                      <option key={b.code} value={b.code}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-navy/65"
                    aria-hidden
                  />
                </div>
                <FieldError id="bank-error" message={errors.bankCode} className="mt-1 text-xs" />
              </div>

              <div>
                <label htmlFor="withdraw-acct" className="mb-1.5 block text-xs font-semibold text-navy">
                  Account Number (10 digits)
                </label>
                <input
                  id="withdraw-acct"
                  type="text"
                  inputMode="numeric"
                  maxLength={10}
                  value={accountNumber}
                  onChange={(e) => {
                    setAccountNumber(e.target.value.replace(/\D/g, "").slice(0, 10));
                    clearError("accountNumber");
                    idempotencyKey.renew();
                  }}
                  placeholder="0123456789"
                  className={cn(
                    control,
                    "w-full px-3 font-amount text-sm font-bold tracking-wider placeholder:font-sans placeholder:text-xs placeholder:font-normal placeholder:tracking-normal placeholder:text-navy/60",
                  )}
                />
                <FieldError id="acct-error" message={errors.accountNumber} className="mt-1 text-xs" />
              </div>
            </div>

            {validNuban && (
              <div className="flex items-center gap-2 rounded-xl border border-success/25 bg-success/10 px-3 py-2 text-xs">
                <UserCheck className="size-4 shrink-0 text-success-strong" aria-hidden />
                {resolvingBank ? (
                  <span className="text-navy/70">Resolving account name...</span>
                ) : (
                  <span className="font-semibold text-success-strong">
                    {resolvedBankRes?.data.accountName ?? "Account verified"}
                  </span>
                )}
              </div>
            )}

            <div>
              <label htmlFor="withdraw-amount" className="mb-1.5 block text-xs font-semibold text-navy">
                Withdrawal Amount (NGN)
              </label>
              <div className="grid grid-cols-4 gap-2">
                {quickAmounts.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setWithdrawAmount(preset);
                      clearError("amountNgn");
                      idempotencyKey.renew();
                    }}
                    className={cn(
                      "h-10 rounded-xl border font-amount text-xs font-bold tabular-nums transition-colors",
                      withdrawAmount === preset
                        ? "border-brand bg-brand/10 text-brand"
                        : "border-navy/10 bg-surface text-navy hover:border-brand/30",
                    )}
                  >
                    {formatNaira(preset, { decimals: 0 })}
                  </button>
                ))}
              </div>

              <div className={cn(control, "mt-2.5 flex items-center gap-2 px-3")}>
                <span className="font-amount text-sm font-bold text-navy/65">₦</span>
                <input
                  id="withdraw-amount"
                  type="number"
                  inputMode="numeric"
                  value={withdrawAmount}
                  onChange={(e) => {
                    setWithdrawAmount(e.target.value);
                    clearError("amountNgn");
                    idempotencyKey.renew();
                  }}
                  placeholder="Enter amount to withdraw"
                  className="w-full min-w-0 bg-transparent font-amount text-sm font-bold text-navy outline-none placeholder:font-sans placeholder:text-xs placeholder:font-normal placeholder:text-navy/60"
                />
              </div>
              <FieldError id="withdraw-amount-error" message={errors.amountNgn} className="mt-1 text-xs" />
            </div>

            <div className="space-y-1.5 rounded-2xl bg-surface p-3.5 text-xs">
              <div className="flex items-center justify-between text-navy/70">
                <span>Bank Transfer Fee</span>
                <span className="font-amount font-semibold tabular-nums text-navy">
                  {formatNaira("50.00")}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-navy/10 pt-1.5 font-semibold text-navy">
                <span>Total Wallet Debit</span>
                <span className="font-amount text-sm font-bold tabular-nums text-navy">
                  {formatNaira(withdrawTotalDebit.toFixed(2))}
                </span>
              </div>
              {withdrawNum > 50000 && (
                <p className="pt-1 text-xs font-medium text-navy/70">
                  Withdrawals above ₦50,000 require Email OTP verification on live accounts.
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={!validNuban || resolvingBank || !resolvedBankRes?.data.accountName}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand text-sm font-bold text-white shadow-[0_8px_20px_rgba(47,47,228,0.24)] transition-colors hover:bg-brand-hover disabled:opacity-50"
            >
              Continue to Withdraw
              <ArrowRight className="size-4" aria-hidden />
            </button>
          </form>
        )}

        {/* SEND P2P TAB */}
        {tab === "p2p" && (
          <form onSubmit={handleOpenP2pConfirm} className="mt-5 space-y-4">
            <div>
              <label htmlFor="p2p-recipient" className="mb-1.5 block text-xs font-semibold text-navy">
                Recipient @username or Email
              </label>
              <input
                id="p2p-recipient"
                type="text"
                value={recipient}
                onChange={(e) => {
                  setRecipient(e.target.value);
                  clearError("recipient");
                  idempotencyKey.renew();
                }}
                placeholder="@chidi or chidi@example.com"
                className={cn(control, "w-full px-3 font-medium placeholder:text-navy/60")}
              />
              <FieldError id="p2p-recipient-error" message={errors.recipient} className="mt-1 text-xs" />

              {validRecipientQuery && (
                <div className="mt-2 flex items-center gap-2 rounded-xl border border-success/25 bg-success/10 px-3 py-2 text-xs">
                  <UserCheck className="size-4 shrink-0 text-success-strong" aria-hidden />
                  {lookingUpUser ? (
                    <span className="text-navy/70">Looking up Wallecta user...</span>
                  ) : (
                    <span className="font-semibold text-success-strong">
                      {lookupUserRes?.data.fullName} (@{lookupUserRes?.data.username})
                    </span>
                  )}
                </div>
              )}
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="p2p-amount" className="text-xs font-semibold text-navy">
                  Amount (NGN)
                </label>
                <span className="text-xs font-semibold text-success-strong">
                  Instant · ₦0 fee
                </span>
              </div>
              <div className={cn(control, "flex items-center gap-2 px-3")}>
                <span className="font-amount text-sm font-bold text-navy/65">₦</span>
                <input
                  id="p2p-amount"
                  type="number"
                  inputMode="numeric"
                  value={p2pAmount}
                  onChange={(e) => {
                    setP2pAmount(e.target.value);
                    clearError("amountNgn");
                    idempotencyKey.renew();
                  }}
                  placeholder="Enter amount"
                  className="w-full min-w-0 bg-transparent font-amount text-sm font-bold text-navy outline-none placeholder:font-sans placeholder:text-xs placeholder:font-normal placeholder:text-navy/60"
                />
              </div>
              <FieldError id="p2p-amount-error" message={errors.amountNgn} className="mt-1 text-xs" />
            </div>

            <div>
              <label htmlFor="p2p-note" className="mb-1.5 block text-xs font-semibold text-navy">
                Note (Optional)
              </label>
              <input
                id="p2p-note"
                type="text"
                maxLength={80}
                value={p2pNote}
                onChange={(e) => setP2pNote(e.target.value)}
                placeholder="What is this transfer for?"
                className={cn(control, "w-full px-3 placeholder:text-navy/60")}
              />
            </div>

            <button
              type="submit"
              disabled={!validRecipientQuery || lookingUpUser || !lookupUserRes?.data.fullName}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand text-sm font-bold text-white shadow-[0_8px_20px_rgba(47,47,228,0.24)] transition-colors hover:bg-brand-hover disabled:opacity-50"
            >
              Continue to Send
              <ArrowRight className="size-4" aria-hidden />
            </button>
          </form>
        )}
      </section>

      {/* Confirm & PIN Bottom Sheet / Modal */}
      {sheetStep !== "closed" && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="wallet-sheet-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-navy/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          onClick={() => !isSubmitting && setSheetStep("closed")}
        >
          <section
            className="w-full max-w-md rounded-t-3xl border border-navy/10 bg-canvas p-5 shadow-2xl sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 id="wallet-sheet-title" className="text-base font-bold text-navy">
                {sheetStep === "confirm"
                  ? tab === "withdraw"
                    ? "Confirm Withdrawal"
                    : "Confirm P2P Transfer"
                  : "Enter Transaction PIN"}
              </h2>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setSheetStep("closed")}
                aria-label="Close modal"
                className="grid size-8 place-items-center rounded-full bg-surface text-navy/70 hover:bg-brand/10"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>

            {sheetStep === "confirm" && (
              <div className="mt-4 space-y-4">
                <dl className="divide-y divide-navy/10 rounded-2xl border border-navy/10 bg-surface px-4 text-xs">
                  {tab === "withdraw" ? (
                    <>
                      <div className="flex justify-between py-3">
                        <dt className="text-navy/65">Bank</dt>
                        <dd className="font-semibold text-navy">{selectedBankName}</dd>
                      </div>
                      <div className="flex justify-between py-3">
                        <dt className="text-navy/65">Account</dt>
                        <dd className="font-amount font-bold text-navy">
                          {accountNumber} · {resolvedBankRes?.data.accountName}
                        </dd>
                      </div>
                      <div className="flex justify-between py-3">
                        <dt className="text-navy/65">Amount</dt>
                        <dd className="font-amount font-bold tabular-nums text-navy">
                          {formatNaira(withdrawNum.toFixed(2))}
                        </dd>
                      </div>
                      <div className="flex justify-between py-3">
                        <dt className="text-navy/65">Fee</dt>
                        <dd className="font-amount font-bold tabular-nums text-navy">
                          {formatNaira("50.00")}
                        </dd>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex justify-between py-3">
                        <dt className="text-navy/65">Recipient</dt>
                        <dd className="font-semibold text-navy">
                          {lookupUserRes?.data.fullName} (@{lookupUserRes?.data.username})
                        </dd>
                      </div>
                      <div className="flex justify-between py-3">
                        <dt className="text-navy/65">Amount</dt>
                        <dd className="font-amount font-bold tabular-nums text-navy">
                          {formatNaira((Number(p2pAmount) || 0).toFixed(2))}
                        </dd>
                      </div>
                      <div className="flex justify-between py-3">
                        <dt className="text-navy/65">Fee</dt>
                        <dd className="font-amount font-bold text-success-strong">Free (₦0.00)</dd>
                      </div>
                    </>
                  )}
                </dl>

                <button
                  type="button"
                  onClick={() => setSheetStep("pin")}
                  className="flex h-12 w-full items-center justify-center rounded-2xl bg-brand text-sm font-bold text-white shadow-[0_8px_20px_rgba(47,47,228,0.24)] hover:bg-brand-hover"
                >
                  Proceed
                </button>
              </div>
            )}

            {sheetStep === "pin" && (
              <div className="mt-4 space-y-4">
                <div className="flex justify-center gap-3 sm:hidden">
                  {pinDigits.map((d, i) => (
                    <div
                      key={i}
                      className={cn(
                        "grid size-12 place-items-center rounded-xl border font-amount text-lg font-bold",
                        d ? "border-brand bg-brand/10 text-brand" : "border-navy/15 bg-surface text-navy/40",
                      )}
                    >
                      {d ? "•" : ""}
                    </div>
                  ))}
                </div>

                <div className="hidden grid-cols-4 gap-3 px-4 sm:grid">
                  {pinDigits.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        pinRefs.current[idx] = el;
                      }}
                      type="password"
                      inputMode="numeric"
                      maxLength={1}
                      aria-label={`PIN digit ${idx + 1}`}
                      value={digit}
                      onChange={(e) => handlePinChange(idx, e.target.value)}
                      onKeyDown={(e) => handlePinKeyDown(idx, e)}
                      className="h-12 w-full rounded-xl border border-navy/20 bg-surface text-center font-amount text-lg font-bold text-navy outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
                    />
                  ))}
                </div>

                {pinError && (
                  <p className="text-center text-xs font-medium text-danger-strong">{pinError}</p>
                )}

                <div className="grid grid-cols-3 gap-2 sm:hidden" role="group" aria-label="PIN keypad">
                  {["1", "2", "3", "4", "5", "6", "7", "8", "9", "clear", "0", "back"].map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => pressNumpad(key)}
                      aria-label={
                        key === "back" ? "Backspace" : key === "clear" ? "Clear PIN" : `Digit ${key}`
                      }
                      className={cn(
                        "grid h-12 place-items-center rounded-xl font-amount text-base font-bold transition-colors active:scale-95",
                        key === "clear" || key === "back"
                          ? "bg-canvas text-xs font-semibold text-navy/75 hover:bg-surface"
                          : "border border-navy/10 bg-surface text-navy hover:bg-brand/10",
                      )}
                    >
                      {key === "back" ? (
                        <Delete className="size-5" aria-hidden />
                      ) : key === "clear" ? (
                        "Clear"
                      ) : (
                        key
                      )}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleConfirmPinSubmit}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand text-sm font-bold text-white shadow-[0_8px_20px_rgba(47,47,228,0.24)] transition-colors hover:bg-brand-hover disabled:opacity-60"
                >
                  <LockKeyhole className="size-4" aria-hidden />
                  {isSubmitting ? "Processing..." : "Confirm & Authorize"}
                </button>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
