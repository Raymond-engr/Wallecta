"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  Check,
  Clock,
  Copy,
  Delete,
  LockKeyhole,
  RefreshCw,
  ShieldCheck,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { BackButton } from "@/components/app/back-button";
import { EmptyState, ErrorFallback } from "@/components/app/state-notice";
import { FieldError } from "@/components/ui/field-error";
import { normaliseApiError } from "@/lib/api-error";
import { useIdempotencyKey } from "@/lib/idempotency";
import { formatNaira } from "@/lib/money";
import { withPin } from "@/lib/pin-vault";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";
import {
  buyCryptoSchema,
  CRYPTO_ASSET_NETWORKS,
  sellCryptoConfirmSchema,
  sellCryptoQuoteSchema,
} from "@/lib/validations/crypto";
import {
  useBuyCryptoMutation,
  useConfirmCryptoSellMutation,
  useGetCryptoRatesQuery,
  useGetCryptoSellQuoteMutation,
} from "@/store/api/servicesApi";
import type {
  BuyCryptoReceipt,
  ConfirmCryptoSellReceipt,
  CryptoAssetId,
  CryptoNetworkId,
  CryptoPayoutDestination,
  CryptoRateItem,
  CryptoSellQuote,
} from "@/types/api/services";
import { CryptoAssetBadge } from "./asset-badge";
import { DepositQrCode } from "./deposit-qr";

type Side = "buy" | "sell";
type FieldName =
  | "asset"
  | "network"
  | "amountNgn"
  | "walletAddress"
  | "cryptoAmount"
  | "bankCode"
  | "accountNumber";
type FieldErrors = Partial<Record<FieldName, string>>;
type SheetStep = "closed" | "review" | "pin" | "buy-receipt" | "sell-deposit";

const FIELD_ORDER: FieldName[] = [
  "asset",
  "network",
  "amountNgn",
  "walletAddress",
  "cryptoAmount",
  "bankCode",
  "accountNumber",
];

const SIDES = [
  { id: "buy" as const, label: "Buy Crypto", icon: ArrowDownLeft },
  { id: "sell" as const, label: "Sell Crypto", icon: ArrowUpRight },
];

const BUY_QUICK_AMOUNTS = [10000, 25000, 50000, 100000];

const SELL_QUICK_AMOUNTS: Record<CryptoAssetId, string[]> = {
  USDT: ["25", "50", "100", "500"],
  USDC: ["25", "50", "100", "500"],
  BTC: ["0.001", "0.005", "0.01", "0.05"],
  SOL: ["0.5", "1", "5", "10"],
};

const ADDRESS_PLACEHOLDERS: Record<CryptoNetworkId, string> = {
  "TRC-20": "Paste TRC-20 address (starts with T...)",
  "BEP-20": "Paste BEP-20 address (starts with 0x...)",
  Polygon: "Paste Polygon address (starts with 0x...)",
  Solana: "Paste Solana wallet address",
  Bitcoin: "Paste Bitcoin address (1..., 3..., or bc1...)",
};

const NIGERIAN_BANKS = [
  { code: "058", name: "GTBank" },
  { code: "044", name: "Access Bank" },
  { code: "057", name: "Zenith Bank" },
  { code: "011", name: "First Bank" },
  { code: "033", name: "UBA" },
  { code: "50211", name: "Kuda Microfinance Bank" },
  { code: "999992", name: "OPay" },
  { code: "999991", name: "PalmPay" },
];

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function CryptoTradePanel() {
  const {
    data: ratesRes,
    isLoading: ratesLoading,
    isError: ratesError,
    refetch: refetchRates,
  } = useGetCryptoRatesQuery();
  const [buyCrypto, { isLoading: isBuying }] = useBuyCryptoMutation();
  const [getSellQuote, { isLoading: isQuoting }] = useGetCryptoSellQuoteMutation();
  const [confirmSell, { isLoading: isConfirmingSell }] = useConfirmCryptoSellMutation();
  const idempotencyKey = useIdempotencyKey();

  const rates = useMemo<CryptoRateItem[]>(() => ratesRes?.data ?? [], [ratesRes]);

  const [side, setSide] = useState<Side>("buy");
  const [asset, setAsset] = useState<CryptoAssetId>("USDT");
  const [assetPage, setAssetPage] = useState(0);
  const [assetPageSize, setAssetPageSize] = useState(6);
  const [network, setNetwork] = useState<CryptoNetworkId>("TRC-20");

  // Buy state
  const [amountNgn, setAmountNgn] = useState("25000");
  const [walletAddress, setWalletAddress] = useState("");

  // Sell state
  const [cryptoAmount, setCryptoAmount] = useState("50");
  const [lockedQuote, setLockedQuote] = useState<CryptoSellQuote | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [payoutDestination, setPayoutDestination] =
    useState<CryptoPayoutDestination>("WALLET");
  const [bankCode, setBankCode] = useState("058");
  const [accountNumber, setAccountNumber] = useState("");

  // Shared sheet, PIN, and receipt state
  const [errors, setErrors] = useState<FieldErrors>({});
  const [sheetStep, setSheetStep] = useState<SheetStep>("closed");
  const [pinDigits, setPinDigits] = useState<string[]>(["", "", "", ""]);
  const [pinError, setPinError] = useState("");
  const [buyReceipt, setBuyReceipt] = useState<BuyCryptoReceipt | null>(null);
  const [sellReceipt, setSellReceipt] = useState<ConfirmCryptoSellReceipt | null>(null);
  const [copiedDeposit, setCopiedDeposit] = useState(false);
  const pinRefs = useRef<Array<HTMLInputElement | null>>([]);

  const selectedRate = useMemo(
    () => rates.find((r) => r.asset === asset) ?? rates[0],
    [rates, asset],
  );

  const availableNetworks = CRYPTO_ASSET_NETWORKS[asset];
  const isSubmitting = isBuying || isConfirmingSell;
  const quoteExpired = lockedQuote !== null && secondsLeft <= 0;

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const sync = () => {
      setAssetPageSize(mq.matches ? 8 : 6);
      setAssetPage(0);
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const assetPages = useMemo(() => {
    const pages: CryptoRateItem[][] = [];
    for (let i = 0; i < rates.length; i += assetPageSize) {
      pages.push(rates.slice(i, i + assetPageSize));
    }
    return pages;
  }, [rates, assetPageSize]);

  const currentAssets = assetPages[assetPage] ?? assetPages[0] ?? [];

  // Countdown timer for the 20-minute locked sell quote
  useEffect(() => {
    if (!lockedQuote) return;
    const expiresAtMs = new Date(lockedQuote.expiresAt).getTime();
    const timer = window.setInterval(() => {
      setSecondsLeft(Math.max(0, Math.floor((expiresAtMs - Date.now()) / 1000)));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockedQuote]);

  useEffect(() => {
    if (sheetStep === "closed") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSheetStep("closed");
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sheetStep]);

  useEffect(() => {
    if (sheetStep === "pin" && window.matchMedia("(min-width: 640px)").matches) {
      setTimeout(() => pinRefs.current[0]?.focus(), 50);
    }
  }, [sheetStep]);

  const parsedBuyNgn = /^\d+(\.\d{1,2})?$/.test(amountNgn.trim())
    ? Number(amountNgn.trim())
    : 0;

  const estimatedBuyCrypto = useMemo(() => {
    const rateNum = Number(selectedRate?.buyRateNgn ?? 0);
    if (!parsedBuyNgn || !rateNum) return "0";
    const decimals = asset === "BTC" ? 6 : asset === "SOL" ? 4 : 2;
    return (parsedBuyNgn / rateNum).toFixed(decimals);
  }, [parsedBuyNgn, selectedRate, asset]);

  const parsedSellCrypto = /^\d+(\.\d{1,8})?$/.test(cryptoAmount.trim())
    ? Number(cryptoAmount.trim())
    : 0;

  const estimatedSellNgn = useMemo(() => {
    const rateNum = Number(selectedRate?.sellRateNgn ?? 0);
    if (!parsedSellCrypto || !rateNum) return "0.00";
    return (parsedSellCrypto * rateNum).toFixed(2);
  }, [parsedSellCrypto, selectedRate]);

  function clearError(name: FieldName) {
    setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev));
  }

  function changeSide(next: Side) {
    setSide(next);
    setErrors({});
    idempotencyKey.renew();
  }

  function selectAsset(nextAsset: CryptoAssetId) {
    setAsset(nextAsset);
    const nextNetworks = CRYPTO_ASSET_NETWORKS[nextAsset];
    setNetwork(nextNetworks[0]);
    setLockedQuote(null);
    setErrors({});
    if (side === "sell") {
      setCryptoAmount(SELL_QUICK_AMOUNTS[nextAsset][1]);
    }
    idempotencyKey.renew();
  }

  function selectNetwork(nextNetwork: CryptoNetworkId) {
    setNetwork(nextNetwork);
    setLockedQuote(null);
    clearError("network");
    clearError("walletAddress");
    idempotencyKey.renew();
  }

  async function pasteAddress() {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setWalletAddress(text.trim());
        clearError("walletAddress");
      }
    } catch {
      toast.error("Unable to read clipboard. Paste the address manually.");
    }
  }

  function mapValidationErrors(error: z.ZodError): boolean {
    const fieldErrors: Record<string, string[] | undefined> =
      z.flattenError(error).fieldErrors;
    setErrors({
      asset: fieldErrors.asset?.[0],
      network: fieldErrors.network?.[0],
      amountNgn: fieldErrors.amountNgn?.[0],
      walletAddress: fieldErrors.walletAddress?.[0],
      cryptoAmount: fieldErrors.cryptoAmount?.[0],
      bankCode: fieldErrors.bankCode?.[0],
      accountNumber: fieldErrors.accountNumber?.[0],
    });
    const firstInvalid = FIELD_ORDER.find((name) => fieldErrors[name]?.length);
    if (firstInvalid) document.getElementById(firstInvalid)?.focus();
    return false;
  }

  async function handleRequestQuote() {
    const parsed = sellCryptoQuoteSchema.safeParse({
      asset,
      network,
      cryptoAmount,
    });
    if (!parsed.success) {
      mapValidationErrors(parsed.error);
      return;
    }

    setErrors({});
    try {
      const res = await getSellQuote({
        asset,
        network,
        cryptoAmount: parsed.data.cryptoAmount,
      }).unwrap();
      setLockedQuote(res.data);
      setSecondsLeft(
        Math.max(0, Math.floor((new Date(res.data.expiresAt).getTime() - Date.now()) / 1000)),
      );
      idempotencyKey.renew();
      toast.success(res.message);
    } catch (err) {
      const normalized = normaliseApiError(err);
      if (Object.keys(normalized.fields).length > 0) {
        setErrors(normalized.fields as FieldErrors);
        return;
      }
      toast.error(normalized.message);
    }
  }

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (side === "buy") {
      const parsed = buyCryptoSchema.safeParse({
        asset,
        network,
        amountNgn,
        walletAddress,
      });
      if (!parsed.success) {
        mapValidationErrors(parsed.error);
        return;
      }
      setErrors({});
      setPinDigits(["", "", "", ""]);
      setPinError("");
      setSheetStep("review");
      return;
    }

    // Sell side: step 1 requests quote if none locked or if expired
    if (!lockedQuote || quoteExpired) {
      void handleRequestQuote();
      return;
    }

    // Sell side: step 2 validates payout destination & opens review sheet
    const parsedConfirm = sellCryptoConfirmSchema.safeParse({
      payoutDestination,
      bankCode,
      accountNumber,
    });
    if (!parsedConfirm.success) {
      mapValidationErrors(parsedConfirm.error);
      return;
    }

    setErrors({});
    setPinDigits(["", "", "", ""]);
    setPinError("");
    setSheetStep("review");
  }

  function handlePinChange(index: number, value: string) {
    const digit = value.replace(/\D/g, "").slice(-1);
    const next = [...pinDigits];
    next[index] = digit;
    setPinDigits(next);
    if (pinError) setPinError("");
    if (digit && index < 3) {
      pinRefs.current[index + 1]?.focus();
    }
  }

  function handlePinKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !pinDigits[index] && index > 0) {
      pinRefs.current[index - 1]?.focus();
    }
  }

  function pressNumpad(key: string) {
    if (pinError) setPinError("");
    if (key === "clear") {
      setPinDigits(["", "", "", ""]);
      return;
    }
    if (key === "back") {
      const lastFilled = [...pinDigits].reverse().findIndex((d) => d !== "");
      if (lastFilled !== -1) {
        const idx = 3 - lastFilled;
        const next = [...pinDigits];
        next[idx] = "";
        setPinDigits(next);
      }
      return;
    }
    const firstEmpty = pinDigits.findIndex((d) => d === "");
    if (firstEmpty !== -1) {
      const next = [...pinDigits];
      next[firstEmpty] = key;
      setPinDigits(next);
    }
  }

  async function handleConfirmOrder() {
    const pin = pinDigits.join("");
    if (pin.length < 4) {
      setPinError("Enter your 4-digit transaction PIN");
      return;
    }

    try {
      if (side === "buy") {
        const res = await withPin(pin, () =>
          buyCrypto({
            asset,
            network,
            amountNgn: parsedBuyNgn.toFixed(2),
            walletAddress: walletAddress.trim(),
            idempotencyKey: idempotencyKey.get(),
          }).unwrap(),
        );
        setPinDigits(["", "", "", ""]);
        idempotencyKey.renew();
        setBuyReceipt(res.data);
        setSheetStep("buy-receipt");
        toast.success(res.message);
      } else if (lockedQuote) {
        const res = await withPin(pin, () =>
          confirmSell({
            quoteId: lockedQuote.quoteId,
            payoutDestination,
            bankCode: payoutDestination === "BANK" ? bankCode : undefined,
            accountNumber: payoutDestination === "BANK" ? accountNumber.trim() : undefined,
            idempotencyKey: idempotencyKey.get(),
          }).unwrap(),
        );
        setPinDigits(["", "", "", ""]);
        idempotencyKey.renew();
        setSellReceipt(res.data);
        setSheetStep("sell-deposit");
        toast.success(res.message);
      }
    } catch (err) {
      setPinDigits(["", "", "", ""]);
      const normalized = normaliseApiError(err);
      if (normalized.code === "DUPLICATE_IDEMPOTENCY") {
        setSheetStep("closed");
        idempotencyKey.renew();
        toast.success("Already processed.");
        return;
      }
      if (normalized.code === "INVALID_PIN") {
        setPinError(
          `Wrong PIN.${normalized.remainingAttempts !== undefined ? ` ${normalized.remainingAttempts} attempts left.` : ""}`,
        );
        return;
      }
      if (normalized.code === "PIN_LOCKED") {
        setPinError(normalized.message);
        return;
      }
      toast.error(normalized.message);
    }
  }

  async function copyDepositAddress(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedDeposit(true);
      setTimeout(() => setCopiedDeposit(false), 1800);
    } catch {
      toast.error("Could not copy deposit address");
    }
  }

  const selectedBankName =
    NIGERIAN_BANKS.find((b) => b.code === bankCode)?.name ?? "Selected Bank";

  const activeRateText = selectedRate
    ? formatNaira(side === "buy" ? selectedRate.buyRateNgn : selectedRate.sellRateNgn, {
        decimals: 0,
      })
    : "₦0";

  return (
    <>
      <section aria-label="Buy or sell crypto" className={cn(card, "p-4 sm:p-5")}>
        {/* Recessed track + elevated white pill segmented selector */}
        <div
          role="tablist"
          aria-label="Crypto action"
          className="grid grid-cols-2 gap-1 rounded-2xl border border-navy/10 bg-surface p-1"
        >
          {SIDES.map(({ id, label, icon: Icon }) => {
            const active = side === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => changeSide(id)}
                className={cn(
                  "flex h-10 items-center justify-center gap-2 rounded-xl text-xs font-bold transition-all sm:text-sm",
                  active
                    ? "bg-canvas text-navy shadow-[0_1px_3px_rgba(6,6,74,0.08),0_1px_2px_rgba(6,6,74,0.04)]"
                    : "text-navy/65 hover:text-navy",
                )}
              >
                <Icon className={cn("size-4", active ? "text-brand" : "text-navy/50")} aria-hidden />
                {label}
              </button>
            );
          })}
        </div>

        <p className="mt-3 text-xs font-medium text-navy/75">
          {side === "buy"
            ? "Buy directly to your external wallet. Wallecta never holds crypto balances."
            : "Lock a live rate for 20 minutes, send to a one-time address, and receive Naira."}
        </p>

        <form onSubmit={handleFormSubmit} noValidate className="mt-4 flex flex-col gap-4">
          {/* Supported Assets */}
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-navy">Select Asset</span>
              {selectedRate && (
                <span className="font-amount text-xs font-bold tabular-nums text-brand">
                  1 {asset} = {activeRateText}
                </span>
              )}
            </div>

            {ratesLoading && rates.length === 0 ? (
              <div className="grid grid-cols-3 gap-2 md:grid-cols-4 md:gap-2.5">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="h-[84px] animate-pulse rounded-2xl bg-navy/5" />
                ))}
              </div>
            ) : ratesError && rates.length === 0 ? (
              <ErrorFallback
                compact
                title="Unable to load crypto rates"
                onRetry={() => refetchRates()}
              />
            ) : rates.length === 0 ? (
              <EmptyState
                compact
                imageSrc="/images/crypto/empty-orders.png"
                imageAlt="No crypto assets available"
                title="No crypto assets available"
                description="Check back shortly for live crypto rates."
              />
            ) : (
              <>
                <div id="asset" className="grid grid-cols-3 gap-2 md:grid-cols-4 md:gap-2.5">
                  {currentAssets.map((item) => {
                    const active = asset === item.asset;
                    const unitRate = formatNaira(
                      side === "buy" ? item.buyRateNgn : item.sellRateNgn,
                      { decimals: 0 },
                    );
                    return (
                      <button
                        key={item.asset}
                        type="button"
                        aria-pressed={active}
                        onClick={() => selectAsset(item.asset)}
                        className={cn(
                          "flex flex-col items-center justify-center gap-1 rounded-2xl border px-2 py-2.5 text-center transition-all",
                          active
                            ? "border-brand bg-brand/5 ring-2 ring-brand/20"
                            : "border-navy/10 bg-surface hover:border-brand/35",
                        )}
                      >
                        <CryptoAssetBadge asset={item.asset} size="sm" />
                        <span className="text-xs font-bold text-navy">{item.asset}</span>
                        <span className="w-full truncate font-amount text-[11px] font-medium tabular-nums text-navy/70">
                          {unitRate}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {assetPages.length > 1 && (
                  <div
                    className="mt-3 flex items-center justify-center gap-2"
                    role="tablist"
                    aria-label="Crypto asset pages"
                  >
                    {assetPages.map((_, idx) => {
                      const active = idx === assetPage;
                      return (
                        <button
                          key={idx}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          aria-label={`Crypto assets page ${idx + 1}`}
                          onClick={() => setAssetPage(idx)}
                          className={cn(
                            "grid place-items-center rounded-full font-amount text-[11px] font-bold transition-all",
                            active
                              ? "size-[26px] bg-brand text-white shadow-sm"
                              : "size-[22px] border border-navy/15 bg-surface text-navy/70 hover:border-brand/40",
                          )}
                        >
                          {idx + 1}
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}
            <FieldError id="asset-error" message={errors.asset} className="mt-1 text-xs" />
          </div>

          {/* Network Picker: single-row horizontal scroll on mobile */}
          <div>
            <span className="mb-2 block text-xs font-semibold text-navy">Network</span>
            <div
              id="network"
              className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:grid sm:grid-cols-3 sm:overflow-visible sm:pb-0"
            >
              {availableNetworks.map((net) => {
                const active = network === net;
                return (
                  <button
                    key={net}
                    type="button"
                    aria-pressed={active}
                    onClick={() => selectNetwork(net)}
                    className={cn(
                      "h-10 shrink-0 whitespace-nowrap rounded-xl border px-3.5 text-xs font-semibold transition-all",
                      active
                        ? "border-brand bg-brand/10 text-brand"
                        : "border-navy/15 bg-surface text-navy/80 hover:border-brand/35",
                    )}
                  >
                    {net}
                  </button>
                );
              })}
            </div>
            <FieldError id="network-error" message={errors.network} className="mt-1 text-xs" />
          </div>

          {/* BUY FLOW FIELDS */}
          {side === "buy" && (
            <>
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <label htmlFor="amountNgn" className="text-xs font-semibold text-navy">
                    Amount to Spend (NGN)
                  </label>
                  <span className="font-amount text-xs font-bold tabular-nums text-success-strong">
                    Est. {estimatedBuyCrypto} {asset}
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {BUY_QUICK_AMOUNTS.map((preset) => {
                    const active = Number(amountNgn) === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setAmountNgn(String(preset));
                          clearError("amountNgn");
                          idempotencyKey.renew();
                        }}
                        className={cn(
                          "h-10 rounded-xl border font-amount text-xs font-bold tabular-nums transition-all",
                          active
                            ? "border-brand bg-brand/10 text-brand"
                            : "border-navy/15 bg-surface text-navy hover:border-brand/35",
                        )}
                      >
                        ₦{(preset / 1000).toFixed(0)}k
                      </button>
                    );
                  })}
                </div>

                <div className="mt-2.5 flex h-12 items-center rounded-xl border border-navy/15 bg-surface px-3 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
                  <span className="mr-2 font-amount text-sm font-bold text-navy/70">₦</span>
                  <input
                    id="amountNgn"
                    type="text"
                    inputMode="decimal"
                    value={amountNgn}
                    onChange={(e) => {
                      setAmountNgn(e.target.value);
                      clearError("amountNgn");
                      idempotencyKey.renew();
                    }}
                    placeholder="Enter NGN amount (min 5,000)"
                    aria-invalid={Boolean(errors.amountNgn)}
                    className="h-full w-full bg-transparent font-amount text-sm font-bold tabular-nums text-navy outline-none placeholder:font-sans placeholder:text-xs placeholder:font-normal placeholder:text-navy/60"
                  />
                </div>
                <FieldError id="amountNgn-error" message={errors.amountNgn} className="mt-1 text-xs" />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label htmlFor="walletAddress" className="text-xs font-semibold text-navy">
                    External {network} Wallet Address
                  </label>
                  <button
                    type="button"
                    onClick={pasteAddress}
                    className="inline-flex items-center gap-1 rounded-lg bg-surface px-2 py-1 text-[11px] font-semibold text-brand transition-colors hover:bg-brand/10"
                  >
                    <Copy className="size-3" aria-hidden /> Paste
                  </button>
                </div>
                <input
                  id="walletAddress"
                  type="text"
                  value={walletAddress}
                  onChange={(e) => {
                    setWalletAddress(e.target.value);
                    clearError("walletAddress");
                    idempotencyKey.renew();
                  }}
                  placeholder={ADDRESS_PLACEHOLDERS[network]}
                  aria-invalid={Boolean(errors.walletAddress)}
                  className="h-12 w-full rounded-xl border border-navy/15 bg-surface px-3.5 font-mono text-xs text-navy outline-none transition-colors placeholder:font-sans placeholder:text-navy/60 focus:border-brand focus:ring-2 focus:ring-brand/15"
                />
                <FieldError
                  id="walletAddress-error"
                  message={errors.walletAddress}
                  className="mt-1 text-xs"
                />
              </div>
            </>
          )}

          {/* SELL FLOW FIELDS */}
          {side === "sell" && (
            <>
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <label htmlFor="cryptoAmount" className="text-xs font-semibold text-navy">
                    Amount to Sell ({asset})
                  </label>
                  <span className="font-amount text-xs font-bold tabular-nums text-success-strong">
                    Est. {formatNaira(estimatedSellNgn)}
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {SELL_QUICK_AMOUNTS[asset].map((preset) => {
                    const active = cryptoAmount.trim() === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setCryptoAmount(preset);
                          setLockedQuote(null);
                          clearError("cryptoAmount");
                          idempotencyKey.renew();
                        }}
                        className={cn(
                          "h-10 rounded-xl border font-amount text-xs font-bold tabular-nums transition-all",
                          active
                            ? "border-brand bg-brand/10 text-brand"
                            : "border-navy/15 bg-surface text-navy hover:border-brand/35",
                        )}
                      >
                        {preset}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-2.5 flex h-12 items-center rounded-xl border border-navy/15 bg-surface px-3 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
                  <input
                    id="cryptoAmount"
                    type="text"
                    inputMode="decimal"
                    value={cryptoAmount}
                    onChange={(e) => {
                      setCryptoAmount(e.target.value);
                      setLockedQuote(null);
                      clearError("cryptoAmount");
                      idempotencyKey.renew();
                    }}
                    placeholder={`Enter ${asset} amount`}
                    aria-invalid={Boolean(errors.cryptoAmount)}
                    className="h-full w-full bg-transparent font-amount text-sm font-bold tabular-nums text-navy outline-none placeholder:font-sans placeholder:text-xs placeholder:font-normal placeholder:text-navy/60"
                  />
                  <span className="ml-2 rounded-lg bg-canvas px-2 py-1 font-amount text-xs font-bold text-navy">
                    {asset}
                  </span>
                </div>
                <FieldError
                  id="cryptoAmount-error"
                  message={errors.cryptoAmount}
                  className="mt-1 text-xs"
                />
              </div>

              {/* Locked 20-Minute Quote Banner */}
              {lockedQuote && (
                <div
                  className={cn(
                    "rounded-2xl border p-3.5",
                    quoteExpired
                      ? "border-danger/30 bg-danger/5"
                      : "border-brand/25 bg-surface",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Clock
                        className={cn("size-4", quoteExpired ? "text-danger" : "text-brand")}
                        aria-hidden
                      />
                      <span className="text-xs font-bold text-navy">
                        {quoteExpired ? "Quote Expired" : "Rate Locked for 20 Minutes"}
                      </span>
                    </div>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 font-amount text-xs font-bold tabular-nums",
                        quoteExpired
                          ? "bg-danger/15 text-danger-strong"
                          : "bg-brand/10 text-brand",
                      )}
                    >
                      {formatCountdown(secondsLeft)}
                    </span>
                  </div>

                  <div className="mt-2.5 grid grid-cols-2 gap-2 border-t border-navy/10 pt-2.5 text-xs">
                    <div>
                      <p className="text-navy/65">Locked Rate</p>
                      <p className="font-amount font-bold tabular-nums text-navy">
                        {formatNaira(lockedQuote.rateNgn, { decimals: 0 })} / {lockedQuote.asset}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-navy/65">You Receive</p>
                      <p className="font-amount font-bold tabular-nums text-success-strong">
                        {formatNaira(lockedQuote.payoutNgn)}
                      </p>
                    </div>
                  </div>

                  {quoteExpired && (
                    <button
                      type="button"
                      onClick={() => void handleRequestQuote()}
                      className="mt-2.5 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-brand px-3 text-xs font-semibold text-white transition-colors hover:bg-brand-hover"
                    >
                      <RefreshCw className="size-3.5" aria-hidden /> Refresh Quote
                    </button>
                  )}
                </div>
              )}

              {/* Payout Destination (shown once quote is locked, or ready to configure) */}
              <div>
                <span className="mb-2 block text-xs font-semibold text-navy">
                  Payout Destination
                </span>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    aria-pressed={payoutDestination === "WALLET"}
                    onClick={() => {
                      setPayoutDestination("WALLET");
                      clearError("bankCode");
                      clearError("accountNumber");
                    }}
                    className={cn(
                      "flex items-center gap-2.5 rounded-xl border p-3 text-left transition-all",
                      payoutDestination === "WALLET"
                        ? "border-brand bg-brand/5 ring-2 ring-brand/15"
                        : "border-navy/15 bg-surface hover:border-brand/35",
                    )}
                  >
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand/10 text-brand">
                      <Wallet className="size-4" aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-navy">Platform NGN Wallet</p>
                      <p className="text-[11px] text-navy/70">Default &bull; Instant credit</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    aria-pressed={payoutDestination === "BANK"}
                    onClick={() => setPayoutDestination("BANK")}
                    className={cn(
                      "flex items-center gap-2.5 rounded-xl border p-3 text-left transition-all",
                      payoutDestination === "BANK"
                        ? "border-brand bg-brand/5 ring-2 ring-brand/15"
                        : "border-navy/15 bg-surface hover:border-brand/35",
                    )}
                  >
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand/10 text-brand">
                      <Building2 className="size-4" aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-navy">Direct Bank Payout</p>
                      <p className="text-[11px] text-navy/70">Sent to your Nigerian bank</p>
                    </div>
                  </button>
                </div>

                {payoutDestination === "BANK" && (
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="bankCode" className="mb-1 block text-xs font-semibold text-navy">
                        Bank
                      </label>
                      <select
                        id="bankCode"
                        value={bankCode}
                        onChange={(e) => {
                          setBankCode(e.target.value);
                          clearError("bankCode");
                        }}
                        className="h-11 w-full rounded-xl border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
                      >
                        {NIGERIAN_BANKS.map((b) => (
                          <option key={b.code} value={b.code}>
                            {b.name}
                          </option>
                        ))}
                      </select>
                      <FieldError id="bankCode-error" message={errors.bankCode} className="mt-1 text-xs" />
                    </div>
                    <div>
                      <label htmlFor="accountNumber" className="mb-1 block text-xs font-semibold text-navy">
                        Account Number
                      </label>
                      <input
                        id="accountNumber"
                        type="text"
                        inputMode="numeric"
                        maxLength={10}
                        value={accountNumber}
                        onChange={(e) => {
                          setAccountNumber(e.target.value.replace(/\D/g, "").slice(0, 10));
                          clearError("accountNumber");
                        }}
                        placeholder="10-digit account number"
                        className="h-11 w-full rounded-xl border border-navy/15 bg-surface px-3 font-amount text-sm font-bold tabular-nums text-navy outline-none placeholder:font-sans placeholder:text-xs placeholder:font-normal placeholder:text-navy/60 focus:border-brand focus:ring-2 focus:ring-brand/15"
                      />
                      <FieldError
                        id="accountNumber-error"
                        message={errors.accountNumber}
                        className="mt-1 text-xs"
                      />
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {/* Summary Bar & Primary CTA */}
          <div className="rounded-2xl border border-navy/10 bg-surface p-3.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-navy/75">
                {side === "buy" ? "Total Debit" : lockedQuote ? "Locked Payout" : "Estimated Payout"}
              </span>
              <span className="font-amount text-base font-bold tabular-nums text-navy">
                {side === "buy"
                  ? formatNaira(parsedBuyNgn.toFixed(2))
                  : lockedQuote
                    ? formatNaira(lockedQuote.payoutNgn)
                    : formatNaira(estimatedSellNgn)}
              </span>
            </div>

            {side === "buy" ? (
              <button
                type="submit"
                className="mt-3 flex h-11 w-full items-center justify-center rounded-xl bg-brand px-4 text-sm font-bold text-white transition-colors hover:bg-brand-hover"
              >
                Continue to Review
              </button>
            ) : !lockedQuote || quoteExpired ? (
              <button
                type="submit"
                disabled={isQuoting}
                className="mt-3 flex h-11 w-full items-center justify-center rounded-xl bg-brand px-4 text-sm font-bold text-white transition-colors hover:bg-brand-hover disabled:opacity-60"
              >
                {isQuoting ? "Locking Live Rate..." : "Get 20-Min Rate Quote"}
              </button>
            ) : (
              <button
                type="submit"
                className="mt-3 flex h-11 w-full items-center justify-center rounded-xl bg-brand px-4 text-sm font-bold text-white transition-colors hover:bg-brand-hover"
              >
                Confirm Sell Order
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Review + 4-Digit PIN + Receipt / One-Time Deposit Address Bottom Sheet */}
      {sheetStep !== "closed" && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-navy/45 backdrop-blur-[2px] sm:items-center sm:p-4"
          onClick={() => setSheetStep("closed")}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Confirm crypto transaction"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-[24px] border border-navy/10 bg-canvas p-5 shadow-[0_-12px_40px_rgba(6,6,74,0.2)] sm:rounded-[24px]"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-navy/15 sm:hidden" aria-hidden />

            {/* STEP 1: REVIEW */}
            {sheetStep === "review" && (
              <>
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-navy">
                    {side === "buy" ? "Review Crypto Purchase" : "Review Crypto Sale"}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setSheetStep("closed")}
                    aria-label="Close review"
                    className="grid size-8 place-items-center rounded-full bg-surface text-navy hover:bg-brand/10"
                  >
                    <X className="size-4" aria-hidden />
                  </button>
                </div>

                <div className="mt-4 space-y-2.5 rounded-2xl border border-navy/10 bg-surface p-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-navy/70">Asset &amp; Network</span>
                    <span className="font-bold text-navy">
                      {asset} ({network})
                    </span>
                  </div>
                  {side === "buy" ? (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-navy/70">You Receive (Est.)</span>
                        <span className="font-amount font-bold tabular-nums text-navy">
                          {estimatedBuyCrypto} {asset}
                        </span>
                      </div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="shrink-0 text-navy/70">Destination</span>
                        <span className="break-all text-right font-mono text-[11px] font-semibold text-navy">
                          {walletAddress.trim()}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 border-t border-navy/10 pt-2.5">
                        <span className="font-semibold text-navy">Wallet Debit</span>
                        <span className="font-amount text-sm font-bold tabular-nums text-brand">
                          {formatNaira(parsedBuyNgn.toFixed(2))}
                        </span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-navy/70">Crypto Amount</span>
                        <span className="font-amount font-bold tabular-nums text-navy">
                          {lockedQuote?.cryptoAmount} {lockedQuote?.asset}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-navy/70">Payout To</span>
                        <span className="font-semibold text-navy">
                          {payoutDestination === "WALLET"
                            ? "Platform NGN Wallet"
                            : `${selectedBankName} (${accountNumber})`}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 border-t border-navy/10 pt-2.5">
                        <span className="font-semibold text-navy">Locked NGN Payout</span>
                        <span className="font-amount text-sm font-bold tabular-nums text-success-strong">
                          {formatNaira(lockedQuote?.payoutNgn ?? "0.00")}
                        </span>
                      </div>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setSheetStep("pin")}
                  className="mt-4 flex h-11 w-full items-center justify-center rounded-xl bg-brand px-4 text-sm font-bold text-white transition-colors hover:bg-brand-hover"
                >
                  Proceed to PIN
                </button>
              </>
            )}

            {/* STEP 2: 4-DIGIT PIN + MOBILE NUMPAD */}
            {sheetStep === "pin" && (
              <>
                <div className="flex items-center justify-between">
                  <BackButton ariaLabel="Back to review" onClick={() => setSheetStep("review")} />
                  <div className="flex items-center gap-1.5 text-sm font-bold text-navy">
                    <LockKeyhole className="size-4 text-brand" aria-hidden />
                    Enter Transaction PIN
                  </div>
                  <button
                    type="button"
                    onClick={() => setSheetStep("closed")}
                    aria-label="Close PIN modal"
                    className="grid size-8 place-items-center rounded-full bg-surface text-navy hover:bg-brand/10"
                  >
                    <X className="size-4" aria-hidden />
                  </button>
                </div>

                <p className="mt-2 text-center text-xs text-navy/70">
                  Authorize this {side === "buy" ? "crypto purchase" : "crypto sell order"} with your 4-digit PIN.
                </p>

                <div className="mt-4 flex justify-center gap-3">
                  {pinDigits.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        pinRefs.current[idx] = el;
                      }}
                      type="password"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handlePinChange(idx, e.target.value)}
                      onKeyDown={(e) => handlePinKeyDown(idx, e)}
                      aria-label={`PIN digit ${idx + 1}`}
                      className="size-12 rounded-xl border border-navy/20 bg-surface text-center font-amount text-lg font-bold text-navy outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                    />
                  ))}
                </div>

                {pinError && (
                  <p role="alert" className="mt-2.5 text-center text-xs font-semibold text-danger-strong">
                    {pinError}
                  </p>
                )}

                {/* Custom Touch Numpad on Mobile (< sm) */}
                <div className="mt-4 grid grid-cols-3 gap-2 sm:hidden">
                  {["1", "2", "3", "4", "5", "6", "7", "8", "9", "clear", "0", "back"].map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => pressNumpad(key)}
                      className="flex h-12 items-center justify-center rounded-xl bg-surface font-amount text-base font-bold text-navy active:bg-brand/15"
                    >
                      {key === "clear" ? (
                        <span className="font-sans text-xs font-semibold text-navy/70">Clear</span>
                      ) : key === "back" ? (
                        <Delete className="size-5 text-navy/80" aria-hidden />
                      ) : (
                        key
                      )}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => void handleConfirmOrder()}
                  className="mt-4 flex h-11 w-full items-center justify-center rounded-xl bg-brand px-4 text-sm font-bold text-white transition-colors hover:bg-brand-hover disabled:opacity-60"
                >
                  {isSubmitting ? "Processing..." : "Authorize & Submit"}
                </button>
              </>
            )}

            {/* STEP 3A: BUY RECEIPT */}
            {sheetStep === "buy-receipt" && buyReceipt && (
              <>
                <div className="flex flex-col items-center text-center">
                  <span className="grid size-12 place-items-center rounded-full bg-success/15 text-success-strong">
                    <ShieldCheck className="size-6" aria-hidden />
                  </span>
                  <h2 className="mt-3 text-base font-bold text-navy">Crypto Purchase Submitted</h2>
                  <p className="mt-1 text-xs text-navy/70">
                    Reference {buyReceipt.reference}. Coins are on their way to your external wallet.
                  </p>
                </div>

                <div className="mt-4 space-y-2 rounded-2xl border border-navy/10 bg-surface p-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-navy/70">Asset &amp; Network</span>
                    <span className="font-bold text-navy">
                      {buyReceipt.asset} ({buyReceipt.network})
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-navy/70">Estimated Output</span>
                    <span className="font-amount font-bold tabular-nums text-navy">
                      {buyReceipt.estimatedCryptoAmount}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-navy/70">Wallet Debited</span>
                    <span className="font-amount font-bold tabular-nums text-ink-strong">
                      {formatNaira(buyReceipt.amountNgn)}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-2 border-t border-navy/10 pt-2">
                    <span className="shrink-0 text-navy/70">Destination</span>
                    <span className="break-all text-right font-mono text-[11px] font-semibold text-navy">
                      {buyReceipt.walletAddress}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSheetStep("closed")}
                  className="mt-4 flex h-11 w-full items-center justify-center rounded-xl bg-brand px-4 text-sm font-bold text-white transition-colors hover:bg-brand-hover"
                >
                  Done
                </button>
              </>
            )}

            {/* STEP 3B: SELL ONE-TIME DEPOSIT ADDRESS & QR CODE */}
            {sheetStep === "sell-deposit" && sellReceipt && (
              <>
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-navy">Send Crypto to Complete Sale</h2>
                  <button
                    type="button"
                    onClick={() => setSheetStep("closed")}
                    aria-label="Close deposit details"
                    className="grid size-8 place-items-center rounded-full bg-surface text-navy hover:bg-brand/10"
                  >
                    <X className="size-4" aria-hidden />
                  </button>
                </div>

                <p className="mt-1 text-xs text-navy/75">
                  Send{" "}
                  <strong className="font-amount tabular-nums text-navy">
                    {sellReceipt.cryptoAmount} {sellReceipt.asset}
                  </strong>{" "}
                  on <strong>{sellReceipt.network}</strong> to this one-time deposit address.
                </p>

                <div className="mt-4 flex flex-col items-center gap-3 rounded-2xl border border-navy/10 bg-surface p-4">
                  <DepositQrCode address={sellReceipt.depositAddress} />
                  <div className="w-full rounded-xl border border-navy/10 bg-canvas p-2.5">
                    <p className="text-[11px] font-semibold text-navy/65">
                      One-Time Deposit Address ({sellReceipt.network})
                    </p>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <code className="break-all font-mono text-xs font-semibold text-navy">
                        {sellReceipt.depositAddress}
                      </code>
                      <button
                        type="button"
                        onClick={() => void copyDepositAddress(sellReceipt.depositAddress)}
                        aria-label="Copy deposit address"
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-brand/10 px-2.5 py-1.5 text-[11px] font-bold text-brand hover:bg-brand/15"
                      >
                        {copiedDeposit ? (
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
                  </div>
                </div>

                <div className="mt-3 flex items-start gap-2 rounded-xl border border-warning/30 bg-warning/10 p-3 text-xs text-navy">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
                  <p>
                    Only send {sellReceipt.asset} on {sellReceipt.network}. This address expires after
                    this order and cannot be reused.
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between text-xs text-navy/75">
                  <span>Expected Payout ({sellReceipt.payoutDestination === "WALLET" ? "Wallet" : "Bank"})</span>
                  <span className="font-amount font-bold tabular-nums text-success-strong">
                    {formatNaira(sellReceipt.payoutNgn)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setSheetStep("closed")}
                  className="mt-4 flex h-11 w-full items-center justify-center rounded-xl bg-brand px-4 text-sm font-bold text-white transition-colors hover:bg-brand-hover"
                >
                  I Have Sent the Crypto
                </button>
              </>
            )}
          </section>
        </div>
      )}
    </>
  );
}
