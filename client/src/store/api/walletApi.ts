import type { ApiSuccess } from "@/types/api/common";
import type {
  TransactionItem,
  WalletOverviewStats,
  WalletSummary,
  WithdrawArgs,
  WithdrawResult,
} from "@/types/api/wallet";
import { baseApi } from "./baseApi";

export const walletApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getWallet: builder.query<ApiSuccess<WalletSummary>, void>({
      query: () => "/wallet",
      providesTags: ["Wallet"],
    }),
    getWalletOverview: builder.query<ApiSuccess<WalletOverviewStats>, { range?: 7 | 30 }>({
      query: ({ range = 7 }) => ({ url: "/wallet/overview", params: { range } }),
      providesTags: ["Wallet", "Transactions"],
    }),
    getTransactions: builder.query<
      ApiSuccess<TransactionItem[]>,
      { page?: number; limit?: number; category?: string; status?: string }
    >({
      query: (params) => ({ url: "/transactions", params }),
      providesTags: ["Transactions"],
      serializeQueryArgs: ({ queryArgs }) => {
        const rest = { ...queryArgs };
        delete rest.page;
        return rest;
      },
      merge: (cache, next, { arg }) => {
        if (!arg.page || arg.page === 1) return next;
        cache.data.push(...next.data);
        cache.meta = next.meta;
      },
      forceRefetch: ({ currentArg, previousArg }) => currentArg?.page !== previousArg?.page,
    }),
    withdraw: builder.mutation<ApiSuccess<WithdrawResult>, WithdrawArgs & { idempotencyKey: string }>({
      query: ({ idempotencyKey, ...body }) => ({
        url: "/wallet/withdraw",
        method: "POST",
        body,
        headers: { "Idempotency-Key": idempotencyKey },
      }),
      invalidatesTags: ["Wallet", "Transactions"],
    }),
  }),
});

export const {
  useGetWalletQuery,
  useGetWalletOverviewQuery,
  useGetTransactionsQuery,
  useWithdrawMutation,
} = walletApi;
