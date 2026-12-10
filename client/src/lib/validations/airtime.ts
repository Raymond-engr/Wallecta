import { z } from "zod";

const network = z.enum(["mtn", "airtel", "glo", "9mobile"], { error: "Choose a network" });

// Nigerian mobile numbers are 10 digits after +234 (7, 8 or 9 first). A leading 0 is dropped.
const phone = z
  .string()
  .trim()
  .min(1, "Enter a phone number")
  .transform((value) => value.replace(/\D/g, "").replace(/^0/, ""))
  .pipe(z.string().regex(/^[789]\d{9}$/, "Enter a valid Nigerian phone number"));

/** Both tabs share the network and phone fields. `kind` is the active tab. */
export const purchaseSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("airtime"),
    network,
    phone,
    // Kept as a string: it comes from a text field or a quick-amount chip.
    // The ₦50 minimum is a guess (not in Figma), confirm with the API.
    amount: z
      .string()
      .trim()
      .min(1, "Choose or enter an amount")
      .refine((value) => /^\d+$/.test(value) && Number(value) >= 50, "Enter a whole amount of ₦50 or more"),
  }),
  z.object({
    kind: z.literal("data"),
    network,
    phone,
    plan: z.string().min(1, "Choose a data plan"),
  }),
]);

export type PurchaseValues = z.infer<typeof purchaseSchema>;
