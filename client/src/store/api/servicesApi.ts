import type { ApiSuccess } from "@/types/api/common";
import type {
  AirtimeNetworkId,
  AirtimePurchaseRecord,
  BillReceipt,
  BuyCryptoArgs,
  BuyCryptoReceipt,
  BuyGiftCardArgs,
  BuyGiftCardReceipt,
  ConfirmCryptoSellArgs,
  ConfirmCryptoSellReceipt,
  CryptoOrderRecord,
  CryptoRateItem,
  CryptoSellQuote,
  CryptoSellQuoteArgs,
  DataPlanItem,
  GiftCardOrderRecord,
  PayBillArgs,
  SavedPhoneBeneficiary,
  SellGiftCardArgs,
  SellGiftCardReceipt,
} from "@/types/api/services";
import { baseApi } from "./baseApi";

export const servicesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getDataPlans: builder.query<ApiSuccess<DataPlanItem[]>, { network?: AirtimeNetworkId } | void>({
      query: (params) => ({ url: "/bills/data-plans", params: params || undefined }),
    }),
    getSavedNumbers: builder.query<ApiSuccess<SavedPhoneBeneficiary[]>, void>({
      query: () => "/bills/saved-numbers",
      providesTags: ["Beneficiaries"],
    }),
    getRecentAirtimePurchases: builder.query<ApiSuccess<AirtimePurchaseRecord[]>, void>({
      query: () => "/bills/recent-purchases",
      providesTags: ["Transactions"],
    }),
    payBill: builder.mutation<ApiSuccess<BillReceipt>, PayBillArgs & { idempotencyKey: string }>({
      query: ({ idempotencyKey, ...body }) => ({
        url: "/bills/pay",
        method: "POST",
        body,
        headers: { "Idempotency-Key": idempotencyKey },
      }),
      invalidatesTags: ["Wallet", "Transactions"],
    }),
    getGiftCardOrders: builder.query<ApiSuccess<GiftCardOrderRecord[]>, void>({
      query: () => "/giftcards/orders",
      providesTags: ["GiftCardOrders"],
    }),
    buyGiftCard: builder.mutation<
      ApiSuccess<BuyGiftCardReceipt>,
      BuyGiftCardArgs & { idempotencyKey: string }
    >({
      query: ({ idempotencyKey, ...body }) => ({
        url: "/giftcards/buy",
        method: "POST",
        body,
        headers: { "Idempotency-Key": idempotencyKey },
      }),
      invalidatesTags: ["Wallet", "Transactions", "GiftCardOrders"],
    }),
    sellGiftCard: builder.mutation<
      ApiSuccess<SellGiftCardReceipt>,
      SellGiftCardArgs & { idempotencyKey: string }
    >({
      query: ({ idempotencyKey, ...body }) => ({
        url: "/giftcards/sell",
        method: "POST",
        body,
        headers: { "Idempotency-Key": idempotencyKey },
      }),
      // Wallet is only credited when payoutDestination === "WALLET"; invalidating both is safe.
      invalidatesTags: ["Wallet", "Transactions", "GiftCardOrders"],
    }),
    getCryptoRates: builder.query<ApiSuccess<CryptoRateItem[]>, void>({
      query: () => "/crypto/rates",
      providesTags: ["Crypto"],
    }),
    getCryptoOrders: builder.query<ApiSuccess<CryptoOrderRecord[]>, void>({
      query: () => "/crypto/orders",
      providesTags: ["Crypto"],
    }),
    buyCrypto: builder.mutation<
      ApiSuccess<BuyCryptoReceipt>,
      BuyCryptoArgs & { idempotencyKey: string }
    >({
      query: ({ idempotencyKey, ...body }) => ({
        url: "/crypto/buy",
        method: "POST",
        body,
        headers: { "Idempotency-Key": idempotencyKey },
      }),
      invalidatesTags: ["Wallet", "Transactions", "Crypto"],
    }),
    getCryptoSellQuote: builder.mutation<ApiSuccess<CryptoSellQuote>, CryptoSellQuoteArgs>({
      query: (body) => ({
        url: "/crypto/sell/quote",
        method: "POST",
        body,
      }),
      // Do not invalidate Wallet or Transactions here; quoting does not move money yet.
    }),
    confirmCryptoSell: builder.mutation<
      ApiSuccess<ConfirmCryptoSellReceipt>,
      ConfirmCryptoSellArgs & { idempotencyKey: string }
    >({
      query: ({ idempotencyKey, ...body }) => ({
        url: "/crypto/sell/confirm",
        method: "POST",
        body,
        headers: { "Idempotency-Key": idempotencyKey },
      }),
      invalidatesTags: ["Wallet", "Transactions", "Crypto"],
    }),
  }),
});

export const {
  useGetDataPlansQuery,
  useGetSavedNumbersQuery,
  useGetRecentAirtimePurchasesQuery,
  usePayBillMutation,
  useGetGiftCardOrdersQuery,
  useBuyGiftCardMutation,
  useSellGiftCardMutation,
  useGetCryptoRatesQuery,
  useGetCryptoOrdersQuery,
  useBuyCryptoMutation,
  useGetCryptoSellQuoteMutation,
  useConfirmCryptoSellMutation,
} = servicesApi;
