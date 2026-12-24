import { cn } from "@/lib/utils";
import type { TransactionStatus } from "@/types/api/wallet";

const tones = {
  Completed: "bg-success/20 text-success-strong",
  Processing: "bg-pending/20 text-navy",
  Pending: "bg-pending/20 text-navy",
  Failed: "bg-danger/20 text-danger-strong",
  Refunded: "bg-lavender/35 text-navy",
};

export type Status = keyof typeof tones;

export function mapApiStatus(status: TransactionStatus): Status {
  switch (status) {
    case "SUCCESS":
      return "Completed";
    case "PENDING":
      return "Pending";
    case "PROCESSING":
      return "Processing";
    case "REFUNDED":
      return "Refunded";
    case "FAILED":
    default:
      return "Failed";
  }
}

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span
      className={cn(
        "inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold leading-none",
        tones[status],
      )}
    >
      {status}
    </span>
  );
}
