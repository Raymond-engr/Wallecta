import { z } from "zod";

export const updateProfileSchema = z.object({
  firstName: z.string().trim().min(2, "First name must be at least 2 characters").max(40),
  lastName: z.string().trim().min(2, "Last name must be at least 2 characters").max(40),
  phone: z
    .string()
    .trim()
    .regex(/^(\+234|0)[789][01]\d{8}$/, "Enter a valid Nigerian phone number (e.g. +2348012345678)"),
  location: z.string().trim().max(80, "Location must be 80 characters or fewer").optional(),
  dateOfBirth: z.string().trim().optional(),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters")
      .regex(/[A-Z]/, "Include at least one uppercase letter")
      .regex(/[0-9]/, "Include at least one number"),
    confirmPassword: z.string().min(1, "Confirm your new password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const transactionPinSchema = z
  .object({
    currentPin: z.string().optional(),
    newPin: z.string().regex(/^\d{4}$/, "Enter a 4-digit numeric PIN"),
    confirmPin: z.string().regex(/^\d{4}$/, "Confirm your 4-digit PIN"),
  })
  .refine((data) => data.newPin === data.confirmPin, {
    message: "PINs do not match",
    path: ["confirmPin"],
  });

export const createBeneficiarySchema = z.object({
  type: z.enum(["PHONE", "METER", "SMARTCARD", "BANK", "P2P"]),
  label: z.string().trim().min(2, "Enter a nickname (e.g. Mum's MTN)").max(40),
  identifier: z.string().trim().min(3, "Enter the account, meter, phone, or @tag").max(60),
  provider: z.string().trim().max(40).optional(),
});

export const deleteAccountSchema = z.object({
  confirmation: z
    .string()
    .trim()
    .refine((val) => val === "DELETE", {
      message: "Type DELETE in all caps to confirm",
    }),
});
