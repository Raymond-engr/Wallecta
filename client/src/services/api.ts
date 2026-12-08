import axios, { isAxiosError } from "axios";

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api/v1",
  timeout: 15_000,
  headers: { "Content-Type": "application/json" },
});

/** Pull a user-facing message out of an unknown error thrown by the API layer. */
export function getErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (isAxiosError<{ message?: string }>(error)) {
    if (!error.response) return "Can't reach Wallecta right now. Check your connection.";
    return error.response.data?.message ?? fallback;
  }
  return fallback;
}
