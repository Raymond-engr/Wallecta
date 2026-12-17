import { Download, EllipsisVertical, Upload } from "lucide-react";
import { StatusBadge, type Status } from "@/components/app/status-badge";
import { cn } from "@/lib/utils";

export type Transaction = {
  date: string;
  type: "Deposit" | "Withdraw";
  reference: string;
  /** Signed and formatted, e.g. "+₦50,000.00". */
  amount: string;
  status: Status;
};

const columns = ["Date & Time", "Type", "Reference", "Amount", "Status", "Action"];

type Props = {
  rows: Transaction[];
  /** Round Deposit/Withdraw icon before the date. */
  showIcons?: boolean;
  className?: string;
};

export function TransactionsTable({ rows, showIcons, className }: Props) {
  return (
    <div className="overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <table className={cn("w-full min-w-[540px] text-left text-[10px] text-navy", className)}>
        <thead className="bg-brand/10">
          <tr className="h-[29px]">
            {columns.map((h) => (
              <th key={h} scope="col" className="px-2 font-normal first:rounded-tl-xl first:pl-5 last:rounded-tr-xl">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-navy/5">
          {rows.map(({ date, type, reference, amount, status }) => {
            const Icon = type === "Deposit" ? Download : Upload;
            return (
              <tr key={reference} className="h-9 text-navy/50">
                <td className="whitespace-nowrap px-2 pl-4">
                  {showIcons && (
                    <span className={cn("mr-2 inline-grid size-[18px] place-items-center rounded-full align-middle text-white", type === "Deposit" ? "bg-brand" : "bg-warning")}>
                      <Icon className="size-3" aria-hidden />
                    </span>
                  )}
                  {date}
                </td>
                <td className="px-2">{type}</td>
                <td className="whitespace-nowrap px-2">{reference}</td>
                <td className={cn("px-2 font-amount text-[8px] font-bold", amount.startsWith("+") ? "text-success" : "text-danger")}>{amount}</td>
                <td className="px-2"><StatusBadge status={status} /></td>
                <td className="whitespace-nowrap px-2">
                  <button type="button" className="rounded-full bg-brand/20 px-2 text-[8px] text-brand">View</button>
                  <button type="button" aria-label={`More options for ${reference}`} className="ml-2 align-middle"><EllipsisVertical className="size-3" /></button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
