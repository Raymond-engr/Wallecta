# Wallecta RTK Query Integration Guide

**For:** the frontend developer and any AI coding agent building the API layer in `client/`.
**Read with:** `Wallecta_Web_Frontend_PRD.docx` (PRD-FE-002 v1.1) and `FRONTEND_FIGMA_RECONCILIATION.md`.
**Source of the pattern:** the `Raymond-engr/dandelionz_app` repository (Next.js, Redux Toolkit, RTK Query). You do not have access to it, so everything you need from it is written out below. Wallecta has a different backend, so section 3 lists what must change.

## 0. How to use this guide

1. Read sections 1 and 2 so you know the pattern and why it is built that way.
2. Read section 3 before copying anything. A few Dandelionz habits are wrong for a fintech app.
3. Build in the order in section 9.
4. Use section 10 as the pass or fail check.

The backend is being built in parallel. Exact request and response bodies arrive module by module through a contract file that Raymond (the backend developer) will add to the frontend repo. Until a module appears there, use the types in this guide and mock data, keep each shape in one file (`src/types/api/<module>.ts`), and never copy a shape into several components. Where this guide says **TBC**, the backend has not fixed that detail yet.

## 1. The Dandelionz pattern in plain terms

Dandelionz is a multi-role marketplace with a Django backend. Its API layer works like this.

**One `createApi`, many injected files.** `lib/api/baseApi.ts` creates a single API slice with `reducerPath: "api"`, a base query and a list of `tagTypes`, and an empty `endpoints: () => ({})`. Each domain file (`authApi.ts`, `publicApi.ts`, `customerApi.ts`, `vendorApi.ts`, `adminApi.ts`) calls `baseApi.injectEndpoints({ endpoints: (builder) => ({ ... }) })` and exports its hooks at the bottom. Nothing creates a second `createApi`.

**Store.** `lib/store.ts` registers the API reducer, an `auth` slice and a `notification` slice. The API middleware is added with `getDefaultMiddleware().concat(baseApi.middleware)`. `setupListeners(store.dispatch)` is called once. `RootState` and `AppDispatch` are exported from the store file. `lib/hooks.ts` exports typed `useAppDispatch` and `useAppSelector`.

**Base query.** `fetchBaseQuery` with `baseUrl` from `NEXT_PUBLIC_API_URL`. `prepareHeaders` adds `Authorization: Bearer <accessToken>` from the auth slice, skips it for the refresh call, and lets the browser set `Content-Type` when the body is `FormData` (otherwise it sets JSON).

**Re-auth wrapper.** `baseQueryWithReauth` wraps the base query. On a `401` it locks a mutex, calls the refresh endpoint, dispatches new tokens to the auth slice, retries the original request once, and dispatches `logout` if refresh fails. Other requests that fail while the lock is held wait and then retry.

**Endpoint style.**
- Queries: `builder.query<ResponseType, ArgType>({ query: (arg) => ..., providesTags: [...] })`.
- Mutations: `builder.mutation<ResponseType, ArgType>({ query: (body) => ({ url, method, body }), invalidatesTags: [...] })`.
- Query params go in `params`. Optional-arg queries write `params: params || undefined`.
- Response and request types are declared in the same file as the endpoint.
- Tag types are a flat list declared once in `baseApi.ts` (`"Auth"`, `"Wallet"`, `"Order"` and so on).
- A mutation that changes money or status invalidates the tag of every list that shows it.
- Where a mutation should not refresh anything yet, a comment says why (for example a wallet deposit is only credited after payment is verified).
- `onQueryStarted` is used when a query's success should invalidate other tags: `await queryFulfilled; dispatch(api.util.invalidateTags([...]))`, wrapped in `try/catch`.

**Infinite lists.** A paginated query uses `serializeQueryArgs` (ignore `page`), `merge` (append new pages into the cached list, but replace the cache when `page` is missing or 1), and `forceRefetch` (when `page` changes). A small hook, `useInfiniteList`, drives it with an IntersectionObserver sentinel.

**Errors.** `lib/utils.ts` exports `apiError(err, fallback)`. It handles `FETCH_ERROR`, `TIMEOUT_ERROR` and `PARSING_ERROR` first (a network failure must not show a raw JS error), then reads the message from the body, flattens arrays and field-error objects into one string, and always returns a string.

**Using the hooks.** Components call `const [doThing, { isLoading }] = useDoThingMutation()` and then `await doThing(args).unwrap()` inside `try/catch`, show a toast, and handle the error with `apiError`.

**Session.** `app/providers.tsx` restores auth from `localStorage` on load and subscribes to the store to save it. A Next.js `middleware.ts` reads `access_token` and `user_role` cookies, set by client code, to redirect signed-out users to `/login?redirect=...` and to keep roles out of each other's areas.

**SEO fetches.** Server components call the API with plain `fetch(..., { next: { revalidate: 3600 } })` for `generateMetadata` and for the page's first data. Client code then uses RTK Query.

## 2. Why it is built this way (keep these ideas)

- One API slice means one cache, one middleware and one place for tags.
- Tags give automatic refetching after writes, so screens never need manual "reload" calls.
- The re-auth wrapper means no component ever deals with expired tokens.
- Types live next to endpoints, so a model reading one file sees the whole contract.
- The same slices are reused by the Phase 3 React Native app. Keep the API layer free of browser-only code (`window`, `document`, `localStorage`) except in clearly marked adapter files.

## 3. What must be different in Wallecta

| Topic | Dandelionz | Wallecta | Why |
|---|---|---|---|
| Response envelope | `{ success, message?, data }`, with several list shapes mixed in | Every endpoint returns `{ success, message, data, meta?, error? }` | One shape. No per-endpoint selectors. |
| Error shape | `error` or `message`, string or object | `{ success: false, message, error: { code, details: [{ field, message }] } }` | Machine-readable codes drive the UI. |
| Refresh token | Stored in Redux and `localStorage`, sent in the request body | HttpOnly, Secure cookie, rotated on every refresh, never visible to JavaScript | A stolen script must not be able to read it. |
| Access token | Redux and `localStorage` and a cookie | **Memory only** (Redux state, never persisted). Lifetime 15 minutes. | Same reason. |
| Session restore on reload | Read `localStorage` | Call refresh once on app start, then fetch the current user | The cookie is the only durable credential. |
| Mutex | A custom lock with a single stored resolver, so several waiting requests can be left hanging | A shared promise that every waiting request awaits | Correct under many parallel 401s. |
| Fetch credentials | Not needed | `credentials: "include"` on every request | Sends the refresh cookie to `api.wallecta.com`. |
| Surface header | None | `X-App-Surface: web_main` or `companion` | The backend blocks crypto on the companion site. |
| Transaction PIN | Sent in the body | `x-transaction-pin` request header, held outside the Redux store | See section 6.3. |
| Idempotency | None | `Idempotency-Key` header on every money-moving request | Double clicks and retries must not double-debit. |
| Money values | JS numbers and strings mixed | One `Money` type alias, never used in floating arithmetic | The ledger uses decimals. |
| Route guard cookies | `access_token` and `user_role` cookies written by client code | Client-side guard components, plus the app-mode guard | The access token is not persisted. |
| `any` casts | Several | None | Strict TypeScript. |
| Fallback API URL | Falls back to the production URL | No fallback. Fail loudly if `NEXT_PUBLIC_API_URL` is missing. | A missing variable must not send test traffic to production. |

## 4. Backend contract facts you need

You cannot see the Backend PRD, so here is everything in it that touches the client.

### 4.1 Envelope

```jsonc
// Success (HTTP 200 or 201)
{
  "success": true,
  "message": "Airtime purchase completed successfully",
  "data": { },
  "meta": { "page": 1, "limit": 20, "total": 142, "totalPages": 8 }  // only on paginated lists
}

// Failure (HTTP 4xx or 5xx)
{
  "success": false,
  "message": "Insufficient wallet balance for this transaction",
  "error": {
    "code": "INSUFFICIENT_FUNDS",
    "details": [ { "field": "amount", "message": "Required NGN 5,000.00, available NGN 1,250.00" } ]
  }
}
```

The base path is `/api/v1`. Production API host: `api.wallecta.com`. Local default: `http://localhost:5000/api/v1` (already in `.env.example`).

### 4.2 Error codes and what the UI does

| Code | HTTP | Meaning | UI behaviour |
|---|---|---|---|
| `VALIDATION_ERROR` | 400 | Zod validation failed on the server | Map `error.details[].field` to form fields. |
| `UNAUTHORIZED` | 401 | Missing or expired access token | The re-auth wrapper refreshes once, then retries. |
| `INVALID_PIN` | 403 | Wrong transaction PIN. `remainingAttempts` is returned. | Show attempts left. Keep the modal open. |
| `PIN_LOCKED` | 403 | Five wrong PINs. Locked for 30 minutes. | Disable PIN entry. Say when it unlocks. |
| `KYC_TIER_REQUIRED` | 403 | The action needs Tier 1 or Tier 2 | Open the KYC upgrade modal. |
| `SURFACE_RESTRICTED` | 403 | Crypto called from the companion site or app | Go to not-found. This should never show in normal use. |
| `INSUFFICIENT_FUNDS` | 402 | Wallet balance is below amount plus fee | Show the shortfall and a "Fund wallet" button. |
| `DUPLICATE_IDEMPOTENCY` | 409 | The same `Idempotency-Key` is **still being processed** (a double click or a retry that raced the first request). A request that already finished does not give this error: it replays the original response with the header `Idempotent-Replayed: true`. | Show "Processing...". Wait 2 to 3 seconds, refetch the transaction or history, and show the result. Do not create a new key. |
| `IDEMPOTENCY_KEY_REUSED` | 409 | The same key was sent with a different request. | A frontend bug. Never reuse a key after the form changed. Log it and make a new key. |
| `PROVIDER_UNAVAILABLE` | 502 | A vendor lookup failed **before any money moved** (for example a failed meter check). | Say "Service unavailable, try again". Retrying is safe. |
| `PROVIDER_REJECTED` | 422 | The vendor refused the request (for example an unknown meter number). Nothing was charged. | Show the message on the form. Use a new key for the next attempt. |

**A paid action can also end `202 Accepted` with `data.status` = `PROCESSING` (or `PENDING`).** This is not an error. It means the vendor has not confirmed yet, and the money is held, not lost. Show "Processing. We will notify you", keep the transaction in the list, and update it from the `transaction:updated` socket event or by refetching. Never tell the user "failed" or "refunded" for `PROCESSING`; the backend settles it later (or flags it for a human) and the status changes by itself. Statuses the UI must render: `PENDING`, `PENDING_MANUAL_PAYOUT`, `PROCESSING`, `SUCCESS`, `FAILED`, `REFUNDED`.
| `ACTIVE_BALANCE_EXISTS` | 400 | Account deletion blocked by a balance | Show the balance. Tell the user to withdraw first. |
| `FEATURE_DISABLED` | 503 | A CAC-gated module is off | Hide that module. |

Check the `code` field, not the message text.

### 4.3 Required request headers

| Header | When | Value |
|---|---|---|
| `Authorization` | Signed-in requests | `Bearer <accessToken>` |
| `X-App-Surface` | Every request | `web_main` on wallecta.com, `companion` on app.wallecta.com. Comes from `NEXT_PUBLIC_APP_MODE` (`main` or `companion`). |
| `Idempotency-Key` | Every POST that moves money or creates an order | A UUID v4 made once per user intent (section 6.2) |
| `x-transaction-pin` | Every debit | The 6-digit PIN (section 6.3) |
| `Content-Type` | JSON bodies | `application/json`. Do not set it for `FormData`. |

### 4.4 Session lifecycle

- **Register:** first name, last name, email, `username` (the `@tag`; 3 to 20 lowercase letters and digits), phone (`+234...`), password, optional referral code. A 6-digit email OTP is sent.
- **Verify email**, then **set a 6-digit transaction PIN** straight away.
- **Tokens:** a JWT access token (15 minutes) and a refresh token (30 days) in an HttpOnly Secure cookie. The refresh token rotates on every refresh.
- **Email OTP** is also required for bank withdrawals above NGN 50,000, crypto sell payouts and sign-ins from an unrecognised device.
- **PIN:** five wrong tries lock PIN actions for 30 minutes.
- **Account deletion:** `DELETE /api/v1/account` with the PIN and the confirmation string `DELETE`.
- Exact field names in login and refresh responses are **TBC** until the auth contract is published. Mobile will need a different way to carry the refresh token because React Native has no HttpOnly cookie. That is a backend decision. Keep token handling behind the small adapter in section 5.3 so the Expo app can swap it.

### 4.5 Endpoint paths named so far

The Backend PRD names these paths. Bodies are **TBC** unless the contract file has them. Paths not listed here are not decided yet.

| Module | Paths |
|---|---|
| Auth | register, login, refresh (`/auth/refresh`), email OTP, password reset |
| Users | `GET /users/lookup?query=@tag`, saved beneficiaries, `DELETE /account`, `POST /users/push-token` (mobile only) |
| Wallet | `POST /wallet/virtual-account`, `POST /wallet/withdraw`, `POST /wallet/p2p` |
| Bills | `POST /bills/verify` (meter owner, smartcard owner or betting account name; must succeed before pay), `POST /bills/pay` |
| Gift cards | `GET /giftcards/rates` (public, no sign-in), `POST /giftcards/buy`, `POST /giftcards/sell` |
| eSIMs | `GET /esims/destinations`, `GET /esims/plans?country=GB`, `POST /esims/purchase`, `GET /esims/orders/:id`, `POST /esims/orders/:id/topup` |
| Flights | `POST /flights/search`, `POST /flights/revalidate`, `POST /flights/book`, `POST /flights/:id/modification-request` |
| Cards | `POST /cards`, `POST /cards/:id/fund`, `PATCH /cards/:id/freeze`, `GET /cards/:id/transactions`, `GET /cards/:id/sensitive` |
| Crypto | `POST /crypto/buy`, `POST /crypto/sell/quote`, `POST /crypto/sell/confirm` |
| Admin | Rates, KYC queue, payouts, transactions, users. Paths **TBC**. |

### 4.6 Money

The backend stores money as decimals and never as floats. Treat every amount from the API as a string until the contract file says otherwise.

```ts
// src/types/api/common.ts
export type Money = string;   // "142500.00". Never do arithmetic on this. Format for display only.
```

If the contract later returns numbers, change this one line.

**Wallet balances shown to the user.** The wallet has more than one balance. Show the spendable total as "Wallet balance". Show the referral balance separately, labelled **"Bonus (utilities only)"**, with the note "Can be used for airtime, data, electricity and cable. Cannot be withdrawn." Never add it into the withdrawable amount. Money funded by card can be spent on bills, eSIMs and flights but not withdrawn or sent to another user; the contract file will say which balance each action can use, so do not hard-code that rule.

## 5. Target file layout

Paths follow the PRD tree. Files marked **added** are not in the PRD tree but are needed.

```
src/
  store/
    index.ts              configureStore, setupListeners, RootState, AppDispatch
    hooks.ts              useAppDispatch, useAppSelector            (added)
    slices/
      authSlice.ts        user, kycTier, accessToken, featureFlags, authReady
    api/
      baseApi.ts          fetchBaseQuery, reauth wrapper, tagTypes, createApi
      authApi.ts          register, login, refresh, OTP, PIN, logout, me   (added)
      publicApi.ts        rates and other no-sign-in endpoints             (added)
      walletApi.ts        wallet, virtual account, withdrawals, P2P, referrals
      servicesApi.ts      bills, gift cards, eSIMs, flights, cards, crypto
      adminApi.ts         admin queries and mutations
  types/api/
    common.ts             ApiSuccess, ApiFailure, ApiMeta, Money
    <module>.ts           one file per backend module
  lib/
    api-error.ts          normaliseApiError, apiErrorMessage, field error mapping
    app-mode.ts           isCompanion, appSurface
    idempotency.ts        useIdempotencyKey
    pin-vault.ts          withPin
    token-storage.ts      memory token adapter
    server-fetch.ts       server-side fetch with revalidate (for metadata and sitemap)
  providers/
    store-provider.tsx    <Provider store>, AuthBootstrap
    socket-provider.tsx   Socket.io client, cache invalidation
```

## 6. Code templates

These are starting points. Keep names and behaviour.

### 6.1 Types

```ts
// src/types/api/common.ts
export type Money = string;

export interface ApiMeta { page: number; limit: number; total: number; totalPages: number }

export interface ApiSuccess<T> {
  success: true;
  message: string;
  data: T;
  meta?: ApiMeta;
}

export interface ApiErrorDetail { field?: string; message: string }

export interface ApiFailure {
  success: false;
  message: string;
  error: { code: string; details?: ApiErrorDetail[] };
}
```

### 6.2 Base query with single-flight refresh

```ts
// src/store/api/baseApi.ts
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { BaseQueryFn, FetchArgs, FetchBaseQueryError } from "@reduxjs/toolkit/query";
import type { RootState } from "../index";
import { accessTokenRefreshed, signedOut } from "../slices/authSlice";
import { appSurface } from "@/lib/app-mode";
import { readPin } from "@/lib/pin-vault";
import type { ApiSuccess } from "@/types/api/common";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL;
if (!BASE_URL) throw new Error("NEXT_PUBLIC_API_URL is not set");

const rawBaseQuery = fetchBaseQuery({
  baseUrl: BASE_URL,
  credentials: "include",                       // sends the HttpOnly refresh cookie
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as RootState).auth.accessToken;
    if (token) headers.set("Authorization", `Bearer ${token}`);
    headers.set("X-App-Surface", appSurface);   // "web_main" | "companion"
    const pin = readPin();                      // only set while withPin() is running
    if (pin) headers.set("x-transaction-pin", pin);
    return headers;                             // fetchBaseQuery sets JSON Content-Type for plain objects and leaves FormData alone
  },
});

const NO_REFRESH = ["/auth/login", "/auth/register", "/auth/refresh", "/auth/verify-email"];
const urlOf = (args: string | FetchArgs) => (typeof args === "string" ? args : args.url);

// One shared promise. Every request that gets a 401 while a refresh is running awaits the same promise.
let refreshing: Promise<boolean> | null = null;

const baseQueryWithReauth: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (args, api, extra) => {
  let result = await rawBaseQuery(args, api, extra);

  if (result.error?.status === 401 && !NO_REFRESH.some((p) => urlOf(args).startsWith(p))) {
    refreshing ??= (async () => {
      const res = await rawBaseQuery({ url: "/auth/refresh", method: "POST" }, api, extra);
      if (!res.data) return false;
      const { accessToken } = (res.data as ApiSuccess<{ accessToken: string }>).data; // field name TBC
      api.dispatch(accessTokenRefreshed(accessToken));
      return true;
    })().finally(() => { refreshing = null; });

    if (await refreshing) result = await rawBaseQuery(args, api, extra);   // retry once
    else api.dispatch(signedOut());
  }
  return result;
};

export const baseApi = createApi({
  reducerPath: "api",
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    "Me", "Wallet", "Transactions", "Beneficiaries", "Referrals", "Notifications",
    "GiftCardRates", "GiftCardOrders", "Esims", "EsimOrders", "Flights", "Cards", "CardTransactions",
    "Crypto", "Kyc",
    "AdminOverview", "AdminRates", "AdminKycQueue", "AdminPayouts", "AdminTransactions", "AdminUsers",
  ],
  endpoints: () => ({}),
});
```

Notes for the agent:
- Do not put a mutex flag and a resolver on a plain object, as Dandelionz does. Use the shared promise.
- The refresh path and the access token field name are **TBC**. Change them in this one file when the auth contract lands.
- Do not retry any request twice. After one refresh and one retry, return the result.

### 6.3 Idempotency key and PIN

**Idempotency key.** Make the key once per user intent (one filled-in form). The rule that decides when to reuse it:

- **Reuse the same key** when the outcome is unknown: network error, timeout, any `5xx`, or `DUPLICATE_IDEMPOTENCY`. Retrying with the same key is safe; the backend finds the first attempt and never charges twice.
- **Make a new key** after a definite answer: success, any `4xx` (`VALIDATION_ERROR`, `INSUFFICIENT_FUNDS`, `INVALID_PIN`, ...) or when the user edits the form. A `4xx` is stored against its key, so reusing that key would replay the same error.

```ts
// src/lib/idempotency.ts
"use client";
import { useRef } from "react";

export function useIdempotencyKey() {
  const key = useRef<string>(crypto.randomUUID());
  return { get: () => key.current, renew: () => { key.current = crypto.randomUUID(); } };
}
```

Endpoints take the key as part of their argument and move it to a header. It never goes in the body.

```ts
payBill: builder.mutation<ApiSuccess<BillReceipt>, PayBillArgs>({
  query: ({ idempotencyKey, ...body }) => ({
    url: "/bills/pay", method: "POST", body, headers: { "Idempotency-Key": idempotencyKey },
  }),
  invalidatesTags: ["Wallet", "Transactions"],
}),
```

**PIN.** RTK Query keeps mutation arguments in its store state, which Redux DevTools shows. A PIN passed as a mutation argument would sit there. So the PIN never goes through the arguments. It goes through a short-lived holder that the base query reads when it builds headers.

```ts
// src/lib/pin-vault.ts
let current: string | null = null;
export const readPin = () => current;

export async function withPin<T>(pin: string, run: () => Promise<T>): Promise<T> {
  current = pin;
  try { return await run(); } finally { current = null; }
}
```

```ts
// in a component
await withPin(pin, () => payBill({ ...values, idempotencyKey: key.get() }).unwrap());
```

Rules: never store the PIN in Redux, `localStorage`, React Query-style caches or logs. Clear the PIN input after every attempt, success or not.

### 6.4 Auth slice

```ts
// src/store/slices/authSlice.ts
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export interface AuthUser {
  id: string; email: string; username: string; firstName: string; lastName: string;
  phone: string; role: "USER" | "SUPER_ADMIN" | "FINANCE_OPS" | "KYC_SUPPORT";
  kycTier: 0 | 1 | 2; referralCode: string;
}
interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;          // memory only. Do not persist.
  featureFlags: Record<string, boolean>; // source TBC
  authReady: boolean;                  // true after the first refresh attempt finishes
}
const initialState: AuthState = { user: null, accessToken: null, featureFlags: {}, authReady: false };

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    signedIn: (s, a: PayloadAction<{ user: AuthUser; accessToken: string; featureFlags?: Record<string, boolean> }>) => {
      s.user = a.payload.user; s.accessToken = a.payload.accessToken;
      s.featureFlags = a.payload.featureFlags ?? s.featureFlags; s.authReady = true;
    },
    accessTokenRefreshed: (s, a: PayloadAction<string>) => { s.accessToken = a.payload; },
    userUpdated: (s, a: PayloadAction<Partial<AuthUser>>) => { if (s.user) Object.assign(s.user, a.payload); },
    authChecked: (s) => { s.authReady = true; },
    signedOut: (s) => { s.user = null; s.accessToken = null; s.authReady = true; },
  },
});
export const { signedIn, accessTokenRefreshed, userUpdated, authChecked, signedOut } = authSlice.actions;
export default authSlice.reducer;
```

User field names and the role list match the Backend PRD's `User` model. Response field names are **TBC**.

### 6.5 Store and typed hooks

```ts
// src/store/index.ts
import { configureStore } from "@reduxjs/toolkit";
import { setupListeners } from "@reduxjs/toolkit/query";
import { baseApi } from "./api/baseApi";
import authReducer from "./slices/authSlice";

export const store = configureStore({
  reducer: { [baseApi.reducerPath]: baseApi.reducer, auth: authReducer },
  middleware: (gdm) => gdm().concat(baseApi.middleware),
});
setupListeners(store.dispatch);
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
```

```ts
// src/store/hooks.ts
import { useDispatch, useSelector } from "react-redux";
import type { RootState, AppDispatch } from "./index";
export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
```

In Next.js App Router, creating one module-level store is what Dandelionz does. It is acceptable here because the store holds no per-request server data. Do not render user data on the server from this store.

### 6.6 Session bootstrap

On first load there is no access token in memory. Ask the server once, using the cookie.

```tsx
// src/providers/store-provider.tsx
"use client";
import { useEffect } from "react";
import { Provider } from "react-redux";
import { store } from "@/store";
import { authApi } from "@/store/api/authApi";
import { authChecked } from "@/store/slices/authSlice";

function AuthBootstrap({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    store.dispatch(authApi.endpoints.restoreSession.initiate())   // refresh, then fetch the current user and sign in
      .unwrap().catch(() => {}).finally(() => store.dispatch(authChecked()));
  }, []);
  return children;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  return <Provider store={store}><AuthBootstrap>{children}</AuthBootstrap></Provider>;
}
```

`restoreSession` is a mutation in `authApi.ts` that calls refresh and then the current-user endpoint, and dispatches `signedIn`. Protected layouts must wait for `authReady` before redirecting, or every page reload bounces to `/login`.

### 6.7 Endpoint file example

```ts
// src/store/api/walletApi.ts
import { baseApi } from "./baseApi";
import type { ApiSuccess } from "@/types/api/common";
import type { WalletSummary, WithdrawArgs, WithdrawResult } from "@/types/api/wallet";

export const walletApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getWallet: builder.query<ApiSuccess<WalletSummary>, void>({
      query: () => "/wallet",                     // path TBC
      providesTags: ["Wallet"],
    }),
    withdraw: builder.mutation<ApiSuccess<WithdrawResult>, WithdrawArgs & { idempotencyKey: string }>({
      query: ({ idempotencyKey, ...body }) => ({
        url: "/wallet/withdraw", method: "POST", body, headers: { "Idempotency-Key": idempotencyKey },
      }),
      invalidatesTags: ["Wallet", "Transactions"],
    }),
  }),
});

export const { useGetWalletQuery, useWithdrawMutation } = walletApi;
```

The envelope stays intact in the type (`ApiSuccess<T>`) as in Dandelionz. Components read `data?.data` for the payload and `res.message` for toasts.

### 6.8 Errors

```ts
// src/lib/api-error.ts
import type { ApiFailure } from "@/types/api/common";

export interface NormalisedError {
  status: number | "FETCH_ERROR" | "TIMEOUT_ERROR" | "PARSING_ERROR" | "UNKNOWN";
  code: string | null;
  message: string;
  fields: Record<string, string>;
  remainingAttempts?: number;
}

export function normaliseApiError(err: unknown, fallback = "Something went wrong. Please try again."): NormalisedError {
  const e = err as { status?: unknown; data?: Partial<ApiFailure> & { remainingAttempts?: number } };
  if (e?.status === "FETCH_ERROR") return base("FETCH_ERROR", "Can't reach Wallecta. Check your connection.");
  if (e?.status === "TIMEOUT_ERROR") return base("TIMEOUT_ERROR", "The request timed out. Please try again.");
  if (e?.status === "PARSING_ERROR") return base("PARSING_ERROR", fallback);

  const body = e?.data;
  const fields: Record<string, string> = {};
  body?.error?.details?.forEach((d) => { if (d.field) fields[d.field] = d.message; });
  return {
    status: typeof e?.status === "number" ? e.status : "UNKNOWN",
    code: body?.error?.code ?? null,
    message: body?.message ?? fallback,
    fields,
    remainingAttempts: (body as { remainingAttempts?: number } | undefined)?.remainingAttempts, // location TBC
  };
  function base(status: NormalisedError["status"], message: string): NormalisedError {
    return { status, code: null, message, fields: {} };
  }
}

export const apiErrorMessage = (err: unknown, fallback?: string) => normaliseApiError(err, fallback).message;
export const hasApiCode = (err: unknown, code: string) => normaliseApiError(err).code === code;
```

Typical use in a handler:

```ts
try {
  const res = await withPin(pin, () => withdraw({ ...values, idempotencyKey: key.get() }).unwrap());
  toast.success(res.message);
  key.renew();
} catch (err) {
  const e = normaliseApiError(err);
  if (e.code === "DUPLICATE_IDEMPOTENCY") { toast.info("Still processing..."); return refetchHistory(); }   // keep the same key
  if (e.code === "KYC_TIER_REQUIRED") return openKycModal();
  if (e.code === "INVALID_PIN") return setPinError(`Wrong PIN. ${e.remainingAttempts ?? ""} attempts left.`);
  if (Object.keys(e.fields).length) return setFieldErrors(e.fields);   // from VALIDATION_ERROR
  toast.error(e.message);
}
```

### 6.9 Paginated lists

Use the Dandelionz merge pattern for infinite lists (transactions, admin ledger). The `meta` block gives `page` and `totalPages`.

```ts
getTransactions: builder.query<ApiSuccess<Transaction[]>, { page?: number; limit?: number; category?: string; status?: string }>({
  query: (params) => ({ url: "/transactions", params }),     // path TBC
  providesTags: ["Transactions"],
  serializeQueryArgs: ({ queryArgs }) => { const { page, ...rest } = queryArgs; return rest; },
  merge: (cache, next, { arg }) => {
    if (!arg.page || arg.page === 1) return next;            // page 1 replaces the cache
    cache.data.push(...next.data);
    cache.meta = next.meta;
  },
  forceRefetch: ({ currentArg, previousArg }) => currentArg?.page !== previousArg?.page,
}),
```

Use plain page buttons (no merge) for admin tables and for the `/transactions` page, which has pagination in the design.

### 6.10 Server-side fetch for SEO

Public data (gift card rates, eSIM destinations if public) is needed on the server for metadata, JSON-LD and the sitemap. Server components cannot use hooks, so use a small helper.

```ts
// src/lib/server-fetch.ts
import type { ApiSuccess } from "@/types/api/common";

export async function serverFetch<T>(path: string, revalidate = 3600): Promise<T | null> {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}${path}`, { next: { revalidate } });
    if (!res.ok) return null;
    return ((await res.json()) as ApiSuccess<T>).data;
  } catch { return null; }
}
```

Return `null` on any failure so a metadata or sitemap function never crashes the build. This is how Dandelionz fetches products for `generateMetadata`.

## 7. Cache rules

After a mutation succeeds, invalidate these tags.

| Mutation | Invalidate |
|---|---|
| Any bill, gift card, eSIM, flight, card or crypto purchase | `Wallet`, `Transactions`, plus the module's own tag |
| Withdrawal, P2P | `Wallet`, `Transactions` |
| Gift card sell paid to the wallet | `Wallet`, `Transactions`, `GiftCardOrders` |
| Gift card sell paid to a bank | `Transactions`, `GiftCardOrders` |
| Card fund | `Wallet`, `Cards`, `CardTransactions` |
| Freeze or unfreeze | `Cards` |
| KYC submit | `Kyc`, `Me` |
| Set PIN, update profile | `Me` |
| Add or delete a beneficiary | `Beneficiaries` |
| Logout | Call `baseApi.util.resetApiState()` so the next person on this browser sees no cached data |

Do not invalidate after a step that has not moved money yet (a quote, a name lookup, a fare re-check). Write a one-line comment that says why, as Dandelionz does.

Never keep `getSensitiveCardDetails` cached. Use `keepUnusedDataFor: 0` on that query.

## 8. Realtime (Socket.io)

- One provider inside the signed-in layout. Connect with the access token in the handshake `auth` field. Reconnect with the new token after a refresh. Disconnect on sign-out.
- On a balance or order event, **invalidate tags**. Do not hand-edit cache unless the payload is complete.
- Events needed: wallet balance changed, order status changed, card 3DS one-time code, crypto trade settled. Event names and payloads are **TBC** in the contract file.
- Production runs behind Nginx with the Socket.io path `/socket.io/`. Use `NEXT_PUBLIC_SOCKET_URL` (the API host without `/api/v1`).
- No sockets on public pages.

## 9. Build order

1. `.env.example`: add `NEXT_PUBLIC_APP_MODE=main` and `NEXT_PUBLIC_SOCKET_URL`.
2. `types/api/common.ts`, `lib/app-mode.ts`, `lib/api-error.ts`, `lib/idempotency.ts`, `lib/pin-vault.ts`.
3. `store/` with `authSlice`, `baseApi`, `index`, `hooks`. Install `@reduxjs/toolkit` and `react-redux`. This is the one agreed new dependency pair.
4. `authApi.ts` and the session bootstrap. Convert `/login` and `/signup` from axios to RTK. Keep the visual layer unchanged.
5. Route guards: signed-in layout waits for `authReady`; admin layout checks the role; crypto routes call `notFound()` when `isCompanion`.
6. `publicApi.ts` and the landing and gift card rate estimator.
7. `walletApi.ts` and the wallet and dashboard pages.
8. `servicesApi.ts`, one vertical at a time: bills, gift cards, eSIMs, flights, cards, crypto.
9. `adminApi.ts`.
10. Socket provider.
11. Delete `src/services/` when nothing imports it.

Convert one page per branch and keep `npm run typecheck && npm run lint && npm run build` green at each step.

## 10. Pass or fail checklist

- One `createApi` with `reducerPath: "api"`. All other files use `injectEndpoints`.
- No `any`. No casts except the single envelope cast in the refresh path.
- Access token is in memory only. No token in `localStorage`, `sessionStorage` or a client-written cookie.
- `credentials: "include"` and `X-App-Surface` are on every request.
- Exactly one refresh runs when several requests get a 401 at once.
- Every money-moving mutation sends `Idempotency-Key`. The key is stable across a retry of the same intent.
- No PIN in mutation arguments, Redux state, logs or storage.
- Errors are read by `code`. `DUPLICATE_IDEMPOTENCY` means "still processing": wait and refetch, keep the key. A `202` with `PROCESSING` is shown as a pending transaction, never as a failure.
- Protected pages wait for `authReady` before redirecting.
- Logout calls `resetApiState()`.
- `NEXT_PUBLIC_API_URL` has no hard-coded fallback.
- API layer has no `window`, `document` or `localStorage` outside `lib/token-storage.ts` and the providers, so the Expo app can reuse it.

## 11. Prompt for your coding agent

```text
Build the API layer for the Wallecta web client in client/ using Redux Toolkit and RTK Query.

Read first: RTK_QUERY_INTEGRATION_GUIDE.md (this file), FRONTEND_FIGMA_RECONCILIATION.md, Wallecta_Web_Frontend_PRD.docx, client/CONVENTIONS.md and client/AGENTS.md.

Follow section 1 (the Dandelionz pattern) and section 3 (the required differences). Use the layout in section 5 and the templates in section 6. Build in the order in section 9, one step per branch. Do not guess backend paths or response fields marked TBC: keep each guess in one file under src/types/api and say so in FRONTEND_PROGRESS.md. If Raymond has added a contract file to the repo, read it first and treat it as the source of truth over this guide.

Do not add dependencies other than @reduxjs/toolkit and react-redux without asking. Do not change the visual design of any existing page. Finish each step with npm run typecheck, npm run lint, npm run build, and a commit message.
```
