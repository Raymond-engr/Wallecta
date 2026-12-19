"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const STORAGE_KEY = "wallecta-pin-lockout";
export const MAX_PIN_ATTEMPTS = 5;
export const PIN_LOCK_MS = 30 * 60 * 1000;
export const PIN_LENGTH = 6;

type LockState = { attempts: number; lockedUntil: number };

const EMPTY: LockState = { attempts: 0, lockedUntil: 0 };

function readState(): LockState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...EMPTY };
    const parsed = JSON.parse(raw) as Partial<LockState>;
    return {
      attempts: Number(parsed.attempts) || 0,
      lockedUntil: Number(parsed.lockedUntil) || 0,
    };
  } catch {
    return { ...EMPTY };
  }
}

function writeState(state: LockState) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable — lockout still applies for this session */
  }
}

function formatRemaining(ms: number) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/**
 * Persisted transaction-PIN failure lockout: 5 wrong attempts lock payments
 * for 30 minutes across reloads. Recovery links are rendered by PinPad.
 */
export function usePinLockout() {
  const [state, setState] = useState<LockState>(EMPTY);
  const [now, setNow] = useState(0);
  const hydrated = useRef(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const loaded = readState();
      const currentTime = Date.now();
      if (loaded.lockedUntil && loaded.lockedUntil <= currentTime) {
        const reset = { ...EMPTY };
        writeState(reset);
        setState(reset);
      } else {
        setState(loaded);
      }
      setNow(currentTime);
      hydrated.current = true;
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const remainingMs = state.lockedUntil ? Math.max(0, state.lockedUntil - now) : 0;
  const isLocked = remainingMs > 0;

  useEffect(() => {
    if (!isLocked) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [isLocked]);

  useEffect(() => {
    if (!hydrated.current || !state.lockedUntil) return;
    if (state.lockedUntil <= Date.now()) {
      const timer = window.setTimeout(() => {
        const next = { ...EMPTY };
        writeState(next);
        setState(next);
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [state.lockedUntil, now]);

  const recordFailure = useCallback(() => {
    const current = readState();
    const currentTime = Date.now();
    const baseAttempts = current.lockedUntil && current.lockedUntil <= currentTime ? 0 : current.attempts;
    const attempts = baseAttempts + 1;
    const locked = attempts >= MAX_PIN_ATTEMPTS;
    const next: LockState = locked
      ? { attempts: 0, lockedUntil: currentTime + PIN_LOCK_MS }
      : { attempts, lockedUntil: 0 };
    writeState(next);
    setState(next);
    setNow(currentTime);
    return { locked, attemptsLeft: Math.max(0, MAX_PIN_ATTEMPTS - attempts) };
  }, []);

  const reset = useCallback(() => {
    writeState({ ...EMPTY });
    setState({ ...EMPTY });
    setNow(Date.now());
  }, []);

  return {
    isLocked,
    remainingMs,
    remainingLabel: formatRemaining(remainingMs),
    recordFailure,
    reset,
  };
}

export function isInvalidPinError(error: { code: string | null; status: number | string }): boolean {
  if (error.code === "INVALID_PIN" || error.code === "WRONG_PIN") return true;
  return error.status === 401 && error.code !== "UNAUTHORIZED";
}
