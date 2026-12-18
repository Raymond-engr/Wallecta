import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { BaseQueryFn, FetchArgs, FetchBaseQueryError } from "@reduxjs/toolkit/query";
import { appSurface } from "@/lib/app-mode";
import { resolveApiStub } from "@/lib/api-stubs";
import { readPin } from "@/lib/pin-vault";
import { tokenStorage } from "@/lib/token-storage";
import type { RefreshTokenData } from "@/types/api/auth";
import type { ApiSuccess } from "@/types/api/common";
import { accessTokenRefreshed, signedOut } from "../slices/authSlice";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL;
if (!BASE_URL) {
  throw new Error("NEXT_PUBLIC_API_URL is not set");
}

interface AuthSliceState {
  auth?: {
    accessToken?: string | null;
  };
}

const rawBaseQuery = fetchBaseQuery({
  baseUrl: BASE_URL,
  credentials: "include",
  prepareHeaders: (headers, { getState }) => {
    const state = getState() as AuthSliceState;
    const token = state.auth?.accessToken ?? tokenStorage.getAccessToken();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    headers.set("X-App-Surface", appSurface);
    const pin = readPin();
    if (pin) {
      headers.set("x-transaction-pin", pin);
    }
    return headers;
  },
});

const NO_REFRESH = ["/auth/login", "/auth/register", "/auth/refresh", "/auth/verify-email"];
const urlOf = (args: string | FetchArgs) => (typeof args === "string" ? args : args.url);

// One shared promise. Every request that gets a 401 while a refresh is running awaits the same promise.
let refreshing: Promise<boolean> | null = null;

const baseQueryWithReauth: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  api,
  extra,
) => {
  let result = await rawBaseQuery(args, api, extra);

  if (result.error?.status === "FETCH_ERROR") {
    const stub = resolveApiStub(args);
    if (stub) {
      if ("__stubError" in stub) {
        return { error: { status: stub.status, data: stub.body } };
      }
      return { data: stub };
    }
  }

  if (result.error?.status === 401 && !NO_REFRESH.some((p) => urlOf(args).startsWith(p))) {
    refreshing ??= (async () => {
      const res = await rawBaseQuery({ url: "/auth/refresh", method: "POST" }, api, extra);
      if (!res.data) return false;
      const { accessToken } = (res.data as ApiSuccess<RefreshTokenData>).data;
      tokenStorage.setAccessToken(accessToken);
      api.dispatch(accessTokenRefreshed(accessToken));
      return true;
    })().finally(() => {
      refreshing = null;
    });

    if (await refreshing) {
      result = await rawBaseQuery(args, api, extra);
    } else {
      tokenStorage.clear();
      api.dispatch(signedOut());
    }
  }

  return result;
};

export const baseApi = createApi({
  reducerPath: "api",
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    "Me",
    "Wallet",
    "Transactions",
    "Beneficiaries",
    "Referrals",
    "Notifications",
    "GiftCardRates",
    "GiftCardOrders",
    "Bills",
    "Esims",
    "EsimOrders",
    "Flights",
    "Cards",
    "CardTransactions",
    "Crypto",
    "Kyc",
    "AdminOverview",
    "AdminRates",
    "AdminKycQueue",
    "AdminPayouts",
    "AdminTransactions",
    "AdminUsers",
  ],
  endpoints: () => ({}),
});
