import { z } from "zod";
import { emptyData } from "./common";
import { defineEndpoint } from "./define";

export const deleteAccount = defineEndpoint({
  id: "account.delete",
  method: "DELETE",
  path: "/account",
  auth: "access-token",
  summary: "Delete the signed-in user's account (required by the app stores).",
  headers: [{ name: "x-transaction-pin", required: true, description: "The 4-digit transaction PIN." }],
  body: z.object({ confirmation: z.literal("DELETE") }),
  successStatus: 200,
  data: emptyData,
  errors: ["PIN_REQUIRED", "INVALID_PIN", "PIN_LOCKED", "ACTIVE_BALANCE_EXISTS", "VALIDATION_ERROR", "UNAUTHORIZED", "RATE_LIMITED"],
  notes: [
    "The user types the word DELETE. `ACTIVE_BALANCE_EXISTS` means money is still in the wallet: tell them to withdraw it or spend it first.",
    "After success, clear local state and go to the landing page.",
  ],
  example: { body: { confirmation: "DELETE" }, data: {}, message: "Your account was deleted" },
});

export const requestAccountDeletion = defineEndpoint({
  id: "account.requestDeletion",
  method: "POST",
  path: "/account/deletion-request",
  auth: "none",
  summary: "For a signed-out user: email a 30-minute link that confirms the deletion.",
  body: z.object({ email: z.email() }),
  successStatus: 200,
  data: emptyData,
  errors: ["VALIDATION_ERROR", "RATE_LIMITED"],
  notes: ["Always answers 200, so the page says \"If an account exists, we emailed a link\"."],
  example: { body: { email: "ngozi.eze@example.com" }, data: {}, message: "If an account exists, we sent a link" },
});

export const confirmAccountDeletion = defineEndpoint({
  id: "account.confirmDeletion",
  method: "POST",
  path: "/account/deletion-confirm",
  auth: "none",
  summary: "Finish a deletion started from the emailed link.",
  body: z.object({ token: z.string().min(20).max(128), password: z.string().min(1).max(256) }),
  successStatus: 200,
  data: emptyData,
  errors: ["VALIDATION_ERROR", "UNAUTHORIZED", "ACTIVE_BALANCE_EXISTS", "RATE_LIMITED"],
  notes: [
    "The link is `${WEB_MAIN_ORIGIN}/account/delete?token=<43 characters>`. The page at `/account/delete` reads `token` from the query string and asks for the password.",
    "`VALIDATION_ERROR` here means the link expired or was already used. `UNAUTHORIZED` means the password was wrong.",
  ],
  example: { body: { token: "q9Zx...43-characters...", password: "a-long-passphrase" }, data: {}, message: "Your account was deleted" },
});

export const accountEndpoints = { deleteAccount, requestAccountDeletion, confirmAccountDeletion } as const;

