import { tokenStorage } from "@/lib/token-storage";
import type {
  AuthSessionData,
  AuthUser,
  LoginArgs,
  RefreshTokenData,
  RegisterArgs,
} from "@/types/api/auth";
import type { ApiSuccess } from "@/types/api/common";
import { signedIn, signedOut } from "../slices/authSlice";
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
  }),
});

export const {
  useLoginMutation,
  useRegisterMutation,
  useGetMeQuery,
  useRestoreSessionMutation,
  useLogoutMutation,
} = authApi;
