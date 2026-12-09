import { z } from "zod";

export const giftCardQuoteSchema = z.object({
  cardType: z.string().min(1, "Choose a card type"),
  // Kept as a string: it is typed into a text field and the rates API does not exist yet.
  amount: z
    .string()
    .trim()
    .min(1, "Enter the card value")
    .refine((value) => Number(value) > 0, "Enter an amount above $0"),
});

export type GiftCardQuoteValues = z.infer<typeof giftCardQuoteSchema>;
