import { TransactionsTable } from "@/components/app/transactions-table";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { transactions } from "./data";

const panel = cn(card, "border-[0.5px] border-brand/20");

/** Figma 36:285. */
export function RecentTransactions() {
  return (
    <section aria-labelledby="crypto-transactions" className={cn(panel, "min-h-[262px] px-[18px] py-3.5")}>
      <h2 id="crypto-transactions" className="text-xs font-semibold leading-[18px]">Recent Crypto Transactions</h2>
      <div className="mt-3">
        <TransactionsTable rows={transactions} className="text-[11px] [&_tbody_tr]:h-10 [&_thead_tr]:h-8" />
      </div>
    </section>
  );
}
