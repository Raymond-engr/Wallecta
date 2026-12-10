"use client";

import { useState } from "react";
import { pageSize, totalTransactions, transactions } from "./data";
import { defaultFilters, filterTransactions, isFiltered, type Filters } from "./filters";
import { TransactionFilters } from "./transaction-filters";
import { TransactionsList } from "./transactions-list";

/**
 * Owns the filter and page state shared by the filter card and the table.
 * Search, type (the category tabs), status and amount filter the sample rows; the date range is only stored.
 * Replace the sample rows with a request when the API exists (add `services/transactions.ts`).
 */
export function TransactionsBrowser() {
  const [filters, setFilters] = useState<Filters>(defaultFilters);
  const [page, setPage] = useState(1);

  const update = (patch: Partial<Filters>) => {
    setFilters((f) => ({ ...f, ...patch }));
    setPage(1);
  };

  const filtered = isFiltered(filters);
  const rows = filtered ? filterTransactions(transactions, filters) : transactions;

  return (
    <div className="grid grid-cols-1 gap-[27px]">
      <TransactionFilters filters={filters} onChange={update} />
      <TransactionsList
        rows={rows}
        total={filtered ? rows.length : totalTransactions}
        pageSize={pageSize}
        page={filtered ? 1 : page}
        onPageChange={setPage}
      />
    </div>
  );
}
