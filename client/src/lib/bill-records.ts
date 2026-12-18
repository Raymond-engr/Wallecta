import type { BillHistoryRecord, UtilityReceipt } from "@/types/api/bills";

function maskTail(value: string, visible = 4) {
  const digits = value.replace(/\D/g, "");
  return `•••• ${digits.slice(-visible)}`;
}

function formatAccountId(value: string) {
  const digits = value.replace(/\D/g, "");
  if (digits.length === 11) return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
  if (digits.length !== 10) return value;
  return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
}

export function utilityReceiptToHistoryRecord(receipt: UtilityReceipt): BillHistoryRecord {
  const details: BillHistoryRecord["details"] = [{ label: "Provider", value: receipt.providerName }];

  if (receipt.service === "cable") {
    details.push(
      { label: "Package", value: receipt.planName ?? "—" },
      { label: "Smartcard", value: formatAccountId(receipt.customerId) },
      { label: "Account name", value: receipt.customerName },
      {
        label: "Duration",
        value: receipt.months === 1 ? "1 month" : `${receipt.months ?? 1} months`,
      },
      ...(receipt.watchUntilLabel ? [{ label: "Active until", value: receipt.watchUntilLabel }] : []),
      { label: "Payment method", value: "NGN Wallet" },
    );
  } else if (receipt.service === "electricity") {
    details.push(
      {
        label: receipt.meterType === "postpaid" ? "Account number" : "Meter number",
        value: formatAccountId(receipt.customerId),
      },
      { label: "Meter type", value: receipt.meterType === "prepaid" ? "Prepaid" : "Postpaid" },
      { label: "Account name", value: receipt.customerName },
      ...(receipt.units ? [{ label: "Units", value: receipt.units }] : []),
      { label: "Payment method", value: "NGN Wallet" },
    );
  } else {
    details.push(
      { label: "Betting account", value: formatAccountId(receipt.customerId) },
      { label: "Account name", value: receipt.accountName ?? receipt.customerName },
      { label: "Platform", value: receipt.providerName },
      { label: "Payment method", value: "NGN Wallet" },
    );
  }

  const title =
    receipt.service === "cable"
      ? `${receipt.providerName} ${receipt.planName ?? ""}`.trim()
      : receipt.service === "electricity"
        ? `${receipt.providerName} ${receipt.meterType ?? ""}`.trim()
        : `${receipt.providerName} top-up`;

  return {
    id: `bill-hist-${Date.now()}`,
    reference: receipt.reference,
    service: receipt.service,
    title,
    subtitle:
      receipt.service === "betting"
        ? `${maskTail(receipt.customerId)} · ${receipt.accountName ?? receipt.customerName} · ${receipt.dateLabel}`
        : `${maskTail(receipt.customerId)} · ${receipt.dateLabel}`,
    amountNgn: receipt.amountNgn,
    dateLabel: receipt.dateLabel,
    createdAt: new Date().toISOString(),
    status: receipt.status,
    details,
    token: receipt.token,
  };
}
