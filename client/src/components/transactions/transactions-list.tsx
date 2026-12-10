"use client";

import { EllipsisVertical } from "lucide-react";
import Image from "next/image";
import { StatusBadge } from "@/components/app/status-badge";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { naira, type Transaction } from "./data";
import { Pagination } from "./pagination";

type Props = {
  rows: Transaction[];
  /** Rows in the whole result, not just this page. */
  total: number;
  pageSize: number;
  page: number;
  onPageChange: (page: number) => void;
};

// Column starts from the design's header (Figma 76:2761), as widths: 146 / 97 / 87 / 69 / 98 / 79 / 58 = 634px.
const columns = [
  { label: "Transaction ID", width: "w-[146px]" },
  { label: "Type", width: "w-[97px]" },
  { label: "Amount", width: "w-[87px]" },
  { label: "Fee", width: "w-[69px]" },
  { label: "Date & Time", width: "w-[98px]" },
  { label: "Status", width: "w-[79px]" },
  { label: "Action", width: "w-[58px]" },
];

const cell = "border-b border-brand/5 font-normal";

/** Figma 76:2760 (664x486): 14px padding, 48px header, 56px rows, 18px footer. */
export function TransactionsList({ rows, total, pageSize, page, onPageChange }: Props) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <section aria-labelledby="transactions-list" className={cn(card, "flex min-h-[486px] flex-col px-[15px] py-3.5")}>
      <h2 id="transactions-list" className="sr-only">
        All transactions
      </h2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[634px] table-fixed border-separate border-spacing-0 text-left text-[10px] text-navy">
          <colgroup>
            {columns.map(({ label, width }) => (
              <col key={label} className={width} />
            ))}
          </colgroup>
          <thead>
            <tr className="h-12 bg-surface text-navy/70">
              {columns.map(({ label }, i) => (
                <th
                  key={label}
                  scope="col"
                  className={cn(
                    "border-y border-brand/5 font-normal first:rounded-l-lg first:border-l last:rounded-r-lg last:border-r",
                    i === 0 && "pl-3.5",
                  )}
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="h-28 text-center text-navy/50">
                  No transactions match your filters.
                </td>
              </tr>
            )}
            {rows.map((t) => (
              <tr key={t.id} className="h-14">
                <th scope="row" className={cn(cell, "pl-3.5")}>
                  <p className="text-black">{t.id}</p>
                  <p className="mt-[3px] text-[8px] text-navy/50">{t.description}</p>
                </th>
                <td className={cell}>
                  <span className="flex items-center gap-1 text-black">
                    <Image src="/images/transactions/type-dot.svg" alt="" width={16} height={16} />
                    {t.category}
                  </span>
                </td>
                <td className={cell}>{naira.format(t.amount)}</td>
                <td className={cell}>{naira.format(t.fee)}</td>
                <td className={cell}>
                  <p>{t.date}</p>
                  <p className="mt-0.5 text-[8px] text-navy/50">{t.time}</p>
                </td>
                <td className={cell}>
                  <StatusBadge status={t.status} />
                </td>
                <td className={cell}>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label={`View ${t.id}`}
                      className="h-[13px] rounded-full bg-brand/10 px-2 text-[8px] leading-[13px] text-brand hover:bg-brand/20"
                    >
                      View
                    </button>
                    <button type="button" aria-label={`More options for ${t.id}`}>
                      <EllipsisVertical className="size-[13px]" aria-hidden />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
        <p className="text-[8px] text-black">
          Showing {from}-{to} of {total.toLocaleString("en-US")} transactions
        </p>
        {pageCount > 1 && <Pagination page={page} pageCount={pageCount} onPageChange={onPageChange} />}
      </div>
    </section>
  );
}
