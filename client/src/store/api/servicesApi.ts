import { readPin } from "@/lib/pin-vault";
import type { ApiSuccess } from "@/types/api/common";
import type {
  BillHistoryRecord,
  BillVerification,
  BillVerifyArgs,
  BuyExamPinsArgs,
  BuyIntlAirtimeArgs,
  ExamPinReceipt,
  IntlAirtimeReceipt,
  PayUtilityArgs,
  UtilityReceipt,
} from "@/types/api/bills";
import type {
  CardSensitiveDetails,
  FundVirtualCardArgs,
  FundVirtualCardReceipt,
  SetCardFrozenArgs,
  VirtualCard,
} from "@/types/api/cards";
import type {
  EsimDestination,
  EsimOrderRecord,
  EsimPlan,
  EsimPurchaseArgs,
  EsimPurchaseReceipt,
  EsimTopupArgs,
  EsimTopupReceipt,
} from "@/types/api/esim";
import type {
  BookFlightArgs,
  FlightBookingReceipt,
  FlightFare,
  FlightFareLock,
  FlightModificationArgs,
  FlightModificationReceipt,
  FlightRevalidateArgs,
  FlightSearchArgs,
} from "@/types/api/flights";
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
    verifyBill: builder.mutation<ApiSuccess<BillVerification>, BillVerifyArgs>({
      query: (body) => ({
        url: "/bills/verify",
        method: "POST",
        body,
      }),
    }),
    payUtilityBill: builder.mutation<
      ApiSuccess<UtilityReceipt>,
      PayUtilityArgs & { idempotencyKey: string }
    >({
      query: ({ idempotencyKey, ...body }) => ({
        url: "/bills/pay",
        method: "POST",
        body,
        headers: { "Idempotency-Key": idempotencyKey, "x-transaction-pin": readPin() ?? "" },
      }),
      invalidatesTags: ["Wallet", "Transactions", "Bills"],
    }),
    getBillHistory: builder.query<ApiSuccess<BillHistoryRecord[]>, void>({
      query: () => "/bills/history",
      providesTags: ["Bills", "Transactions"],
    }),
    buyExamPins: builder.mutation<
      ApiSuccess<ExamPinReceipt>,
      BuyExamPinsArgs & { idempotencyKey: string }
    >({
      query: ({ idempotencyKey, ...body }) => ({
        url: "/bills/exam-pins",
        method: "POST",
        body,
        headers: { "Idempotency-Key": idempotencyKey, "x-transaction-pin": readPin() ?? "" },
      }),
      invalidatesTags: ["Wallet", "Transactions", "Bills"],
    }),
    buyIntlAirtime: builder.mutation<
      ApiSuccess<IntlAirtimeReceipt>,
      BuyIntlAirtimeArgs & { idempotencyKey: string }
    >({
      query: ({ idempotencyKey, ...body }) => ({
        url: "/bills/international-airtime",
        method: "POST",
        body,
        headers: { "Idempotency-Key": idempotencyKey, "x-transaction-pin": readPin() ?? "" },
      }),
      invalidatesTags: ["Wallet", "Transactions", "Bills"],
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
    getCards: builder.query<ApiSuccess<VirtualCard[]>, void>({
      query: () => "/cards",
      providesTags: ["Cards"],
    }),
    fundVirtualCard: builder.mutation<ApiSuccess<FundVirtualCardReceipt>, FundVirtualCardArgs>({
      query: ({ idempotencyKey, cardId, ...body }) => ({
        url: `/cards/${cardId}/fund`,
        method: "POST",
        body,
        headers: { "Idempotency-Key": idempotencyKey, "x-transaction-pin": readPin() ?? "" },
      }),
      invalidatesTags: ["Wallet", "Transactions", "Cards", "CardTransactions"],
    }),
    setCardFrozen: builder.mutation<ApiSuccess<VirtualCard>, SetCardFrozenArgs>({
      query: ({ cardId, frozen }) => ({
        url: `/cards/${cardId}/freeze`,
        method: "PATCH",
        body: { frozen },
      }),
      invalidatesTags: ["Cards"],
    }),
    getCardSensitive: builder.query<ApiSuccess<CardSensitiveDetails>, string>({
      query: (cardId) => ({
        url: `/cards/${cardId}/sensitive`,
        headers: { "x-transaction-pin": readPin() ?? "" },
      }),
      keepUnusedDataFor: 0,
    }),
    searchFlights: builder.mutation<ApiSuccess<FlightFare[]>, FlightSearchArgs>({
      query: (body) => ({
        url: "/flights/search",
        method: "POST",
        body,
      }),
    }),
    revalidateFlightFare: builder.mutation<ApiSuccess<FlightFareLock>, FlightRevalidateArgs>({
      query: (body) => ({
        url: "/flights/revalidate",
        method: "POST",
        body,
      }),
    }),
    bookFlight: builder.mutation<
      ApiSuccess<FlightBookingReceipt>,
      BookFlightArgs & { idempotencyKey: string }
    >({
      query: ({ idempotencyKey, ...body }) => ({
        url: "/flights/book",
        method: "POST",
        body,
        headers: { "Idempotency-Key": idempotencyKey, "x-transaction-pin": readPin() ?? "" },
      }),
      invalidatesTags: ["Wallet", "Transactions", "Flights"],
    }),
    requestFlightModification: builder.mutation<
      ApiSuccess<FlightModificationReceipt>,
      FlightModificationArgs & { idempotencyKey: string }
    >({
      query: ({ idempotencyKey, bookingId, ...body }) => ({
        url: `/flights/${encodeURIComponent(bookingId)}/modification-request`,
        method: "POST",
        body,
        headers: { "Idempotency-Key": idempotencyKey },
      }),
    }),
    getEsimDestinations: builder.query<ApiSuccess<EsimDestination[]>, void>({
      query: () => "/esims/destinations",
      providesTags: ["Esims"],
    }),
    getEsimPlans: builder.query<ApiSuccess<EsimPlan[]>, { country: string }>({
      query: ({ country }) => ({ url: "/esims/plans", params: { country } }),
      providesTags: ["Esims"],
    }),
    getEsimOrders: builder.query<ApiSuccess<EsimOrderRecord[]>, void>({
      query: () => "/esims/orders",
      providesTags: ["EsimOrders", "Transactions"],
    }),
    purchaseEsim: builder.mutation<
      ApiSuccess<EsimPurchaseReceipt>,
      EsimPurchaseArgs & { idempotencyKey: string }
    >({
      query: ({ idempotencyKey, ...body }) => ({
        url: "/esims/purchase",
        method: "POST",
        body,
        headers: { "Idempotency-Key": idempotencyKey, "x-transaction-pin": readPin() ?? "" },
      }),
      invalidatesTags: ["Wallet", "Transactions", "EsimOrders"],
    }),
    topupEsim: builder.mutation<
      ApiSuccess<EsimTopupReceipt>,
      EsimTopupArgs & { idempotencyKey: string }
    >({
      query: ({ idempotencyKey, orderId, ...body }) => ({
        url: `/esims/orders/${orderId}/topup`,
        method: "POST",
        body,
        headers: { "Idempotency-Key": idempotencyKey, "x-transaction-pin": readPin() ?? "" },
      }),
      invalidatesTags: ["Wallet", "Transactions", "EsimOrders"],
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
  useVerifyBillMutation,
  usePayUtilityBillMutation,
  useGetBillHistoryQuery,
  useBuyExamPinsMutation,
  useBuyIntlAirtimeMutation,
  useGetGiftCardOrdersQuery,
  useBuyGiftCardMutation,
  useSellGiftCardMutation,
  useGetCryptoRatesQuery,
  useGetCryptoOrdersQuery,
  useBuyCryptoMutation,
  useGetCryptoSellQuoteMutation,
  useConfirmCryptoSellMutation,
  useGetCardsQuery,
  useFundVirtualCardMutation,
  useSetCardFrozenMutation,
  useLazyGetCardSensitiveQuery,
  useSearchFlightsMutation,
  useRevalidateFlightFareMutation,
  useBookFlightMutation,
  useRequestFlightModificationMutation,
  useGetEsimDestinationsQuery,
  useGetEsimPlansQuery,
  useGetEsimOrdersQuery,
  usePurchaseEsimMutation,
  useTopupEsimMutation,
} = servicesApi;
