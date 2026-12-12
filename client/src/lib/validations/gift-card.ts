import { z } from "zod";

const brandId = z.string().min(1, "Choose a gift card brand");
const country = z.string().min(1, "Choose a region");

const amountUsd = z
  .string()
  .trim()
  .min(1, "Choose or enter a USD amount")
  .refine(
    (v) => /^\d+(\.\d{1,2})?$/.test(v) && Number(v) >= 10 && Number(v) <= 500,
    "Enter an amount between $10 and $500",
  );

export const buyGiftCardSchema = z.object({
  side: z.literal("buy"),
  brandId,
  country,
  amountUsd,
});

export const sellGiftCardSchema = z
  .object({
    side: z.literal("sell"),
    brandId,
    country,
    amountUsd,
    cardCode: z
      .string()
      .trim()
      .min(8, "Enter a valid gift card e-code (at least 8 characters)"),
    payoutDestination: z.enum(["WALLET", "BANK"]),
    bankCode: z.string().optional(),
    accountNumber: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.payoutDestination === "BANK") {
      if (!data.bankCode || data.bankCode.trim().length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["bankCode"],
          message: "Select your payout bank",
        });
      }
      if (!data.accountNumber || !/^\d{10}$/.test(data.accountNumber.trim())) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["accountNumber"],
          message: "Enter a 10-digit account number",
        });
      }
    }
  });

export const giftCardSchema = z.discriminatedUnion("side", [
  buyGiftCardSchema,
  sellGiftCardSchema,
]);

export type GiftCardFormValues = z.infer<typeof giftCardSchema>;
