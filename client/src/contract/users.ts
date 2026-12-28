import { z } from "zod";
import { emptyData, isoDate, isoDateTime } from "./common";
import { kycTier, nameField, phoneField, userRole } from "./auth";
import { defineEndpoint, type HeaderSpec } from "./define";

export const beneficiaryCategory = z.enum(["AIRTIME", "DATA", "ELECTRICITY", "CABLE", "BETTING", "BANK", "WALLECTA_TAG"]);

export const profile = z.object({
  id: z.uuid(),
  firstName: z.string(),
  lastName: z.string(),
  username: z.string(),
  email: z.string(),
  phone: z.string(),
  dateOfBirth: isoDate.nullable(),
  role: userRole,
  kycTier,
  referralCode: z.string(),
  hasPin: z.boolean(),
  /** Set while the PIN is locked after 5 wrong tries. */
  pinLockedUntil: isoDateTime.nullable(),
  emailVerified: z.boolean(),
  createdAt: isoDateTime,
});
export type Profile = z.infer<typeof profile>;

export const beneficiary = z.object({
  id: z.uuid(),
  category: beneficiaryCategory,
  label: z.string(),
  identifier: z.string(),
  providerCode: z.string(),
  metadata: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])).nullable(),
  createdAt: isoDateTime,
});
export type Beneficiary = z.infer<typeof beneficiary>;

const sampleProfile: Profile = {
  id: "0194f2d8-6c1a-7b2e-9a31-5d0c8e4f7a10",
  firstName: "Ngozi",
  lastName: "Eze",
  username: "ngozi",
  email: "ngozi.eze@example.com",
  phone: "+2348031234567",
  dateOfBirth: "1998-04-12",
  role: "USER",
  kycTier: 1,
  referralCode: "NGZ7K2QX",
  hasPin: true,
  pinLockedUntil: null,
  emailVerified: true,
  createdAt: "2026-12-01T09:30:00.000Z",
};
const sampleBeneficiary: Beneficiary = {
  id: "0194f2e1-1d40-7c55-8b0e-2a9f6d31c2b4",
  category: "AIRTIME",
  label: "Mum",
  identifier: "08031234567",
  providerCode: "MTN",
  metadata: null,
  createdAt: "2026-12-03T14:05:00.000Z",
};

const pageQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const getMe = defineEndpoint({
  id: "users.getMe",
  method: "GET",
  path: "/users/me",
  auth: "access-token",
  summary: "The signed-in user's profile.",
  successStatus: 200,
  data: profile,
  errors: ["UNAUTHORIZED"],
  example: { data: sampleProfile, message: "Profile" },
});

const otpHeader: HeaderSpec = {
  name: "x-otp-code",
  required: false,
  description: "Required when `phone` changes: the 6-digit code the API emails after the first attempt.",
};

export const updateMe = defineEndpoint({
  id: "users.updateMe",
  method: "PATCH",
  path: "/users/me",
  auth: "access-token",
  summary: "Edit name, phone or date of birth. Send at least one field.",
  headers: [otpHeader],
  body: z.strictObject({
    firstName: nameField.optional(),
    lastName: nameField.optional(),
    phone: phoneField.optional(),
    dateOfBirth: isoDate.optional(),
  }),
  successStatus: 200,
  data: profile,
  errors: ["OTP_REQUIRED", "OTP_INVALID", "CONFLICT", "VALIDATION_ERROR", "UNAUTHORIZED", "RATE_LIMITED"],
  notes: [
    "Email, username and role cannot be changed here; sending them is a `VALIDATION_ERROR`.",
    "A new phone number first answers `OTP_REQUIRED` (`error.data.field = \"phone\"`), nothing is applied and a code is emailed. Repeat the same request with the code in `x-otp-code`.",
    "`CONFLICT` means the number belongs to someone else. It is checked before any code is sent.",
    "There is no `location` field. Remove it from the profile form or keep it local.",
  ],
  example: { body: { firstName: "Ngozi" }, data: sampleProfile, message: "Profile updated" },
});

export const lookupUser = defineEndpoint({
  id: "users.lookup",
  method: "GET",
  path: "/users/lookup",
  auth: "access-token",
  summary: "Find a Wallecta user by @username or email, to confirm who you are about to pay.",
  query: z.object({ query: z.string().trim().min(3).max(254) }),
  successStatus: 200,
  data: z.object({ username: z.string(), displayName: z.string() }),
  errors: ["NOT_FOUND", "VALIDATION_ERROR", "UNAUTHORIZED", "RATE_LIMITED"],
  notes: ["`displayName` is the first name plus the last initial, for example `Ngozi E.`. Show it before the user confirms a transfer.", "`NOT_FOUND` also covers staff, suspended, unverified and deleted accounts."],
  example: { data: { username: "ngozi", displayName: "Ngozi E." }, message: "User found" },
});

const pushBody = z.object({ token: z.string().min(10).max(512), platform: z.enum(["IOS", "ANDROID", "WEB"]) });

export const registerPushToken = defineEndpoint({
  id: "users.registerPushToken",
  method: "POST",
  path: "/users/push-token",
  auth: "access-token",
  summary: "Save this device's push token.",
  body: pushBody,
  successStatus: 200,
  data: emptyData,
  errors: ["VALIDATION_ERROR", "UNAUTHORIZED", "RATE_LIMITED"],
  example: { body: { token: "ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]", platform: "ANDROID" }, data: {}, message: "Push token saved" },
});

export const deactivatePushToken = defineEndpoint({
  id: "users.deactivatePushToken",
  method: "DELETE",
  path: "/users/push-token",
  auth: "access-token",
  summary: "Stop pushes to this device. Call it just before logout.",
  body: z.object({ token: z.string().min(10).max(512) }),
  successStatus: 200,
  data: emptyData,
  errors: ["VALIDATION_ERROR", "UNAUTHORIZED", "RATE_LIMITED"],
  example: { body: { token: "ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]" }, data: {}, message: "Push token removed" },
});

export const listBeneficiaries = defineEndpoint({
  id: "users.listBeneficiaries",
  method: "GET",
  path: "/users/beneficiaries",
  auth: "access-token",
  summary: "Saved phone numbers, meters, smartcards, bank accounts and Wallecta tags, newest first.",
  query: pageQuery.extend({ category: beneficiaryCategory.optional() }),
  successStatus: 200,
  data: z.array(beneficiary),
  paginated: true,
  errors: ["VALIDATION_ERROR", "UNAUTHORIZED"],
  example: { data: [sampleBeneficiary], message: "Beneficiaries" },
});

export const createBeneficiary = defineEndpoint({
  id: "users.createBeneficiary",
  method: "POST",
  path: "/users/beneficiaries",
  auth: "access-token",
  summary: "Save a beneficiary.",
  body: z.object({
    category: beneficiaryCategory,
    label: z.string().trim().min(1).max(60),
    identifier: z.string().trim().min(1).max(64),
    providerCode: z.string().max(32).optional(),
    metadata: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])).optional(),
  }),
  successStatus: 201,
  data: beneficiary,
  errors: ["VALIDATION_ERROR", "CONFLICT", "LIMIT_EXCEEDED", "UNAUTHORIZED"],
  notes: [
    "`BANK`: `identifier` is the 10-digit account number and `providerCode` (the bank code) is required.",
    "`WALLECTA_TAG`: `identifier` is a username, saved lowercase without `@`.",
    "`metadata` is a flat object with at most 20 keys.",
    "`CONFLICT`: already saved. `LIMIT_EXCEEDED`: 200 saved already.",
  ],
  example: { body: { category: "AIRTIME", label: "Mum", identifier: "08031234567", providerCode: "MTN" }, data: sampleBeneficiary, message: "Beneficiary saved" },
});

export const updateBeneficiary = defineEndpoint({
  id: "users.updateBeneficiary",
  method: "PATCH",
  path: "/users/beneficiaries/:id",
  auth: "access-token",
  summary: "Rename a beneficiary or change its metadata.",
  body: z.object({ label: z.string().trim().min(1).max(60).optional(), metadata: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])).optional() }),
  successStatus: 200,
  data: beneficiary,
  errors: ["NOT_FOUND", "VALIDATION_ERROR", "UNAUTHORIZED"],
  notes: ["Send at least one field. `NOT_FOUND` also covers someone else's beneficiary."],
  example: { body: { label: "Mummy" }, data: { ...sampleBeneficiary, label: "Mummy" }, message: "Beneficiary updated" },
});

export const deleteBeneficiary = defineEndpoint({
  id: "users.deleteBeneficiary",
  method: "DELETE",
  path: "/users/beneficiaries/:id",
  auth: "access-token",
  summary: "Remove a saved beneficiary.",
  successStatus: 200,
  data: emptyData,
  errors: ["NOT_FOUND", "VALIDATION_ERROR", "UNAUTHORIZED"],
  example: { data: {}, message: "Beneficiary removed" },
});

export const usersEndpoints = {
  getMe, updateMe, lookupUser, registerPushToken, deactivatePushToken, listBeneficiaries, createBeneficiary, updateBeneficiary, deleteBeneficiary,
} as const;

