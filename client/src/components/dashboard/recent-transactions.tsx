import Image from "next/image";
import Link from "next/link";
import { ChartNoAxesColumn, EllipsisVertical, Wallet, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { card } from "@/components/wallet/sections";

type Row = {
  id: string;
  title: string;
  category: string;
  detail: string;
  amount: string;
  /** The design paints only the first amount red. */
  danger?: boolean;
  when: string;
  logo?: string; // coloured logo, drawn as is
  glyph?: LucideIcon; // otherwise: icon on a lavender circle
};

// Sample rows from the design; replace with API data.
const rows: Row[] = [
  { id: "1", title: "Spotify Gift Card", category: "Gift Cards", detail: "5000 NGN", amount: "-₦5,000.00", danger: true, when: "2 hours ago", logo: "/images/dashboard/brands/spotify.png" },
  { id: "2", title: "BTC Purchase", category: "Crypto", detail: "0.00005 BTC", amount: "-₦75,000.00", when: "4 hours ago", logo: "/images/dashboard/brands/bitcoin.png" },
  { id: "3", title: "MTN Airtime", category: "Airtime", detail: "07084028447", amount: "-₦1,000.00", when: "6 hours ago", glyph: ChartNoAxesColumn },
  { id: "4", title: "Wallet Deposit", category: "Wallet", detail: "Bank Transfer", amount: "-₦50,000.00", when: "Yesterday", glyph: Wallet },
  { id: "5", title: "Amazon Giftcard", category: "Gift Cards", detail: "25 USD", amount: "-₦38,750.00", when: "Yesterday", logo: "/images/dashboard/brands/amazon.svg" },
];

/** Figma 18:206 (448x450). Rows are 84px apart. */
export function RecentTransactions() {
  return (
    <section aria-labelledby="recent-transactions" className={`${card} overflow-hidden bg-surface pb-1`}>
      <div className="flex items-center justify-between pl-4 pr-[50px] pt-[17px]">
        {/* Figma heading is singular: "Recent Transaction". */}
        <h2 id="recent-transactions" className="text-[22px] font-semibold leading-[22px] text-navy">Recent Transaction</h2>
        <Link href="/transactions" className="text-xs font-semibold leading-[18px] text-brand">View all</Link>
      </div>
      <ul className="mx-[19px] mt-1.5 divide-y divide-navy/10">
        {rows.map(({ id, title, category, detail, amount, danger, when, logo, glyph: Glyph }) => (
          <li key={id} className="flex h-21 pr-1.5 pt-5 last:h-[69px]">
            <div className="flex min-w-0 flex-1 items-start gap-[15px]">
              {logo ? (
                <Image src={logo} alt="" width={36} height={36} className="size-9 shrink-0" />
              ) : (
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-lavender/20 text-brand">
                  {Glyph && <Glyph className="size-6" strokeWidth={1.5} aria-hidden />}
                </span>
              )}
              <div className="min-w-0 self-center">
                <p className="truncate text-xs font-semibold leading-[18px] text-navy">{title}</p>
                <p className="flex items-center gap-[5px] text-[10px] leading-[normal] text-navy">
                  <span className="whitespace-nowrap">{category}</span>
                  <span aria-hidden className="size-0.5 shrink-0 rounded-full bg-navy" />
                  <span className="truncate font-amount">{detail}</span>
                </p>
              </div>
            </div>
            <div className="w-[89px] shrink-0">
              <p className={cn("font-amount text-xs font-bold leading-[18px]", danger ? "text-danger-strong" : "text-ink-strong")}>{amount}</p>
              <p className="mt-0.5 h-3 w-[72px] rounded-full bg-success/20 pl-[13px] text-[8px] leading-3 text-success">Completed</p>
              <p className="mt-px pl-3.5 text-[8px] font-semibold leading-[18px] text-navy/30">{when}</p>
            </div>
            {/* TODO: row actions menu. */}
            <button type="button" aria-label={`More actions for ${title}`} className="ml-px mt-1.5 grid size-6 shrink-0 place-items-center">
              <EllipsisVertical className="size-5" strokeWidth={1.5} aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
