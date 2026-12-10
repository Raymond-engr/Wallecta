import { cn } from "@/lib/utils";

const tones = {
  Completed: "bg-success/20 text-success",
  Processing: "bg-pending/20 text-pending",
  Pending: "bg-pending/20 text-pending",
  Failed: "bg-danger/20 text-danger",
};

export type Status = keyof typeof tones;

export function StatusBadge({ status }: { status: Status }) {
  return <span className={cn("rounded-full px-1.5 py-0.5 text-[8px]", tones[status])}>{status}</span>;
}
