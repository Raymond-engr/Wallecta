"use client";

import { useEffect } from "react";
import { Provider } from "react-redux";
import { store } from "@/store";
import { authApi } from "@/store/api/authApi";
import { authChecked } from "@/store/slices/authSlice";

function AuthBootstrap({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    store
      .dispatch(authApi.endpoints.restoreSession.initiate())
      .unwrap()
      .catch(() => {})
      .finally(() => store.dispatch(authChecked()));
  }, []);

  return children;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  return (
    <Provider store={store}>
      <AuthBootstrap>{children}</AuthBootstrap>
    </Provider>
  );
}
