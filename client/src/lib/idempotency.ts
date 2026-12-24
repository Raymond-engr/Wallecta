"use client";

import { useRef } from "react";

export function useIdempotencyKey() {
  const key = useRef<string>(crypto.randomUUID());
  return {
    get: () => key.current,
    renew: () => {
      key.current = crypto.randomUUID();
    },
  };
}
