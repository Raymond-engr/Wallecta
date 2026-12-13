import { tokenStorage } from "@/lib/token-storage";
import type {
  AuthSessionData,
  AuthUser,
  ChangePasswordArgs,
  CreateBeneficiaryArgs,
  DeleteAccountArgs,
  LoginArgs,
  RefreshTokenData,
  RegisterArgs,
  SavedBeneficiary,
  UpdateProfileArgs,
  UpdateTransactionPinArgs,
  UserPreferences,
} from "@/types/api/auth";
import type { ApiSuccess } from "@/types/api/common";
import { signedIn, signedOut, userUpdated } from "../slices/authSlice";
import { baseApi } from "./baseApi";

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    login: builder.mutation<ApiSuccess<AuthSessionData>, LoginArgs>({
      query: (body) => ({
        url: "/auth/login",
        method: "POST",
        body,
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          tokenStorage.setAccessToken(data.data.accessToken);
          dispatch(signedIn(data.data));
        } catch {
          // Handled by caller via normaliseApiError
        }
      },
    }),
    register: builder.mutation<ApiSuccess<AuthSessionData>, RegisterArgs>({
      query: (body) => ({
        url: "/auth/register",
        method: "POST",
        body,
      }),
    }),
    getMe: builder.query<ApiSuccess<AuthUser>, void>({
      query: () => "/auth/me",
      providesTags: ["Me"],
    }),
    restoreSession: builder.mutation<ApiSuccess<AuthSessionData>, void>({
      async queryFn(_arg, _api, _extra, baseQuery) {
        const refreshRes = await baseQuery({ url: "/auth/refresh", method: "POST" });
        if (refreshRes.error) {
          return { error: refreshRes.error };
        }
        const refreshData = refreshRes.data as ApiSuccess<RefreshTokenData>;
        tokenStorage.setAccessToken(refreshData.data.accessToken);

        const meRes = await baseQuery("/auth/me");
        if (meRes.error) {
          return { error: meRes.error };
        }
        const meData = meRes.data as ApiSuccess<AuthUser>;
        return {
          data: {
            success: true,
            message: "Session restored",
            data: {
              user: meData.data,
              accessToken: refreshData.data.accessToken,
            },
          },
        };
      },
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(signedIn(data.data));
        } catch {
          tokenStorage.clear();
          dispatch(signedOut());
        }
      },
    }),
    logout: builder.mutation<ApiSuccess<null>, void>({
      query: () => ({
        url: "/auth/logout",
        method: "POST",
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
        } finally {
          tokenStorage.clear();
          dispatch(signedOut());
          dispatch(baseApi.util.resetApiState());
        }
      },
    }),
    updateProfile: builder.mutation<ApiSuccess<AuthUser>, UpdateProfileArgs>({
      query: (body) => ({
        url: "/auth/me",
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Me"],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(userUpdated(data.data));
        } catch {
          // Handled by caller
        }
      },
    }),
    changePassword: builder.mutation<ApiSuccess<null>, ChangePasswordArgs>({
      query: (body) => ({
        url: "/auth/change-password",
        method: "POST",
        body,
      }),
    }),
    updateTransactionPin: builder.mutation<ApiSuccess<{ hasTransactionPin: boolean }>, UpdateTransactionPinArgs>({
      query: (body) => ({
        url: "/auth/transaction-pin",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Me"],
    }),
    deleteAccount: builder.mutation<ApiSuccess<null>, DeleteAccountArgs>({
      query: (body) => ({
        url: "/account",
        method: "DELETE",
        body,
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          tokenStorage.clear();
          dispatch(signedOut());
          dispatch(baseApi.util.resetApiState());
        } catch {
          // Handled by caller (e.g. ACTIVE_BALANCE_EXISTS, INVALID_PIN)
        }
      },
    }),
    getBeneficiaries: builder.query<ApiSuccess<SavedBeneficiary[]>, void>({
      query: () => "/users/beneficiaries",
      providesTags: ["Beneficiaries"],
    }),
    addBeneficiary: builder.mutation<ApiSuccess<SavedBeneficiary>, CreateBeneficiaryArgs>({
      query: (body) => ({
        url: "/users/beneficiaries",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Beneficiaries"],
    }),
    deleteBeneficiary: builder.mutation<ApiSuccess<{ id: string }>, string>({
      query: (id) => ({
        url: `/users/beneficiaries/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Beneficiaries"],
    }),
    getPreferences: builder.query<ApiSuccess<UserPreferences>, void>({
      query: () => "/users/preferences",
      providesTags: ["Me"],
    }),
    updatePreferences: builder.mutation<ApiSuccess<UserPreferences>, Partial<UserPreferences>>({
      query: (body) => ({
        url: "/users/preferences",
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Me"],
    }),
  }),
});

export const {
  useLoginMutation,
  useRegisterMutation,
  useGetMeQuery,
  useRestoreSessionMutation,
  useLogoutMutation,
  useUpdateProfileMutation,
  useChangePasswordMutation,
  useUpdateTransactionPinMutation,
  useDeleteAccountMutation,
  useGetBeneficiariesQuery,
  useAddBeneficiaryMutation,
  useDeleteBeneficiaryMutation,
  useGetPreferencesQuery,
  useUpdatePreferencesMutation,
} = authApi;
