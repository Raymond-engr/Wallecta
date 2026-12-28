"use client";

import { useMemo, useRef } from "react";

export function useIdempotencyKey() {
  const key = useRef<string>(crypto.randomUUID());
  return useMemo(
    () => ({
      get: () => key.current,
      renew: () => {
        key.current = crypto.randomUUID();
      },
    }),
    [],
  );
}
