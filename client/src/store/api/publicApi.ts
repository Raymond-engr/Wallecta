import type { ApiSuccess } from "@/types/api/common";
import type { GiftCardRateItem } from "@/types/api/services";
import { baseApi } from "./baseApi";

export const publicApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getGiftCardRates: builder.query<ApiSuccess<GiftCardRateItem[]>, void>({
      query: () => "/giftcards/rates",
      providesTags: ["GiftCardRates"],
    }),
  }),
});

export const { useGetGiftCardRatesQuery } = publicApi;
