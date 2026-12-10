/** Figma 76:2997 to 76:2999. Holds the page's only h1. */
export function TransactionsHeader() {
  return (
    <header className="pt-[5px]">
      <p className="text-xs font-semibold leading-[18px] text-navy">Transactions</p>
      <h1 className="mt-2 text-[28px] font-semibold leading-7 text-navy">Transactions</h1>
      <p className="mt-2 max-w-[400px] text-[10px] leading-[normal] text-navy/60">
        View and manage all your transactions in one place. Track your activity,
        <br className="hidden sm:block" /> check status and access detailed information.
      </p>
    </header>
  );
}
