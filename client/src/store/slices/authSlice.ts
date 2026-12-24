import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { AuthUser } from "@/types/api/auth";

export interface AuthState {
  user: AuthUser | null;
  accessToken: string | null; // memory only. Do not persist.
  featureFlags: Record<string, boolean>;
  authReady: boolean; // true after the first refresh attempt finishes
}

const initialState: AuthState = {
  user: null,
  accessToken: null,
  featureFlags: {},
  authReady: false,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    signedIn: (
      state,
      action: PayloadAction<{
        user: AuthUser;
        accessToken: string;
        featureFlags?: Record<string, boolean>;
      }>,
    ) => {
      state.user = action.payload.user;
      state.accessToken = action.payload.accessToken;
      state.featureFlags = action.payload.featureFlags ?? state.featureFlags;
      state.authReady = true;
    },
    accessTokenRefreshed: (state, action: PayloadAction<string>) => {
      state.accessToken = action.payload;
    },
    userUpdated: (state, action: PayloadAction<Partial<AuthUser>>) => {
      if (state.user) {
        Object.assign(state.user, action.payload);
      }
    },
    authChecked: (state) => {
      state.authReady = true;
    },
    signedOut: (state) => {
      state.user = null;
      state.accessToken = null;
      state.authReady = true;
    },
  },
});

export const {
  signedIn,
  accessTokenRefreshed,
  userUpdated,
  authChecked,
  signedOut,
} = authSlice.actions;

export default authSlice.reducer;
