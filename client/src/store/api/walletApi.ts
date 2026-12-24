import type { ApiSuccess } from "@/types/api/common";
import type { ReferralSummary } from "@/types/api/referrals";
import type {
  BankAccountResolution,
  FundWalletArgs,
  FundWalletResult,
  P2pTransferArgs,
  P2pTransferResult,
  TransactionCategory,
  TransactionItem,
  TransactionStatus,
  UserLookupResult,
  VirtualAccountInfo,
  WalletOverviewStats,
  WalletSummary,
  WithdrawArgs,
  WithdrawResult,
} from "@/types/api/wallet";
import { baseApi } from "./baseApi";

export interface GetTransactionsParams {
  page?: number;
  limit?: number;
  category?: TransactionCategory;
  status?: TransactionStatus;
  search?: string;
}

export const walletApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getWallet: builder.query<ApiSuccess<WalletSummary>, void>({
      query: () => "/wallet",
      providesTags: ["Wallet"],
    }),
    /** Referral stats and activity. The response shape is a stub until the backend contract lands. */
    getReferralSummary: builder.query<ApiSuccess<ReferralSummary>, void>({
      query: () => "/referrals",
      providesTags: ["Referrals"],
    }),
    getWalletOverview: builder.query<ApiSuccess<WalletOverviewStats>, { range?: 7 | 30 }>({
      query: ({ range = 7 }) => ({ url: "/wallet/overview", params: { range } }),
      providesTags: ["Wallet", "Transactions"],
    }),
    getTransactions: builder.query<ApiSuccess<TransactionItem[]>, GetTransactionsParams>({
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
    /** Plain page-button query without infinite-scroll merging, used by /transactions. */
    getPagedTransactions: builder.query<ApiSuccess<TransactionItem[]>, GetTransactionsParams>({
      query: (params) => ({ url: "/transactions", params }),
      providesTags: ["Transactions"],
    }),
    getVirtualAccount: builder.query<ApiSuccess<VirtualAccountInfo>, void>({
      query: () => "/wallet/virtual-account",
      providesTags: ["Wallet"],
    }),
    fundWallet: builder.mutation<
      ApiSuccess<FundWalletResult>,
      FundWalletArgs & { idempotencyKey: string }
    >({
      query: ({ idempotencyKey, ...body }) => ({
        url: "/wallet/fund",
        method: "POST",
        body,
        headers: { "Idempotency-Key": idempotencyKey },
      }),
      invalidatesTags: ["Wallet", "Transactions"],
    }),
    /** Read-only NUBAN lookup; does not move money or invalidate Wallet/Transactions. */
    resolveBankAccount: builder.query<
      ApiSuccess<BankAccountResolution>,
      { bankCode: string; accountNumber: string }
    >({
      query: (params) => ({ url: "/wallet/resolve-account", params }),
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
    /** Read-only @tag/email lookup; does not move money or invalidate Wallet/Transactions. */
    lookupUser: builder.query<ApiSuccess<UserLookupResult>, string>({
      query: (query) => ({ url: "/users/lookup", params: { query } }),
    }),
    sendP2p: builder.mutation<
      ApiSuccess<P2pTransferResult>,
      P2pTransferArgs & { idempotencyKey: string }
    >({
      query: ({ idempotencyKey, ...body }) => ({
        url: "/wallet/p2p",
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
  useGetReferralSummaryQuery,
  useGetWalletOverviewQuery,
  useGetTransactionsQuery,
  useGetPagedTransactionsQuery,
  useGetVirtualAccountQuery,
  useFundWalletMutation,
  useResolveBankAccountQuery,
  useWithdrawMutation,
  useLookupUserQuery,
  useSendP2pMutation,
} = walletApi;
