"use client";

import { useState } from "react";
import { useGetPagedTransactionsQuery } from "@/store/api/walletApi";
import type { TransactionItem } from "@/types/api/wallet";
import {
  defaultTransactionFilters,
  hasActiveFilters,
  type TransactionFilterState,
} from "./filters";
import { TransactionFilters } from "./transaction-filters";
import { TransactionReceiptModal } from "./transaction-receipt-modal";
import { TransactionsList } from "./transactions-list";

const PAGE_SIZE = 8;

export function TransactionsBrowser() {
  const [filters, setFilters] = useState<TransactionFilterState>(defaultTransactionFilters);
  const [page, setPage] = useState(1);
  const [selectedTx, setSelectedTx] = useState<TransactionItem | null>(null);

  const queryArgs = {
    page,
    limit: PAGE_SIZE,
    ...(filters.category !== "ALL" ? { category: filters.category } : {}),
    ...(filters.status !== "ALL" ? { status: filters.status } : {}),
    ...(filters.search.trim() ? { search: filters.search.trim() } : {}),
  };

  const { data, isLoading, isFetching, isError, refetch } =
    useGetPagedTransactionsQuery(queryArgs);

  const updateFilters = (patch: Partial<TransactionFilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
    setPage(1);
  };

  const resetFilters = () => {
    setFilters(defaultTransactionFilters);
    setPage(1);
  };

  const rows = data?.data ?? [];
  const total = data?.meta?.total ?? rows.length;

  return (
    <div className="grid grid-cols-1 gap-4">
      <TransactionFilters
        filters={filters}
        onChange={updateFilters}
        onReset={resetFilters}
      />
      <TransactionsList
        rows={rows}
        total={total}
        pageSize={PAGE_SIZE}
        page={page}
        isLoading={isLoading}
        isFetching={isFetching}
        isError={isError}
        isFiltered={hasActiveFilters(filters)}
        onRetry={() => refetch()}
        onResetFilters={resetFilters}
        onPageChange={setPage}
        onSelect={setSelectedTx}
      />
      <TransactionReceiptModal
        transaction={selectedTx}
        onClose={() => setSelectedTx(null)}
      />
    </div>
  );
}
