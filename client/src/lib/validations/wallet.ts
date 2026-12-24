import { z } from "zod";

export const nigerianBanks = [
  { code: "058", name: "Guaranty Trust Bank (GTBank)" },
  { code: "044", name: "Access Bank" },
  { code: "057", name: "Zenith Bank" },
  { code: "011", name: "First Bank of Nigeria" },
  { code: "033", name: "United Bank for Africa (UBA)" },
  { code: "50211", name: "Kuda Microfinance Bank" },
  { code: "999992", name: "OPay" },
  { code: "50515", name: "Moniepoint" },
] as const;

export const fundWalletSchema = z.object({
  amountNgn: z
    .string()
    .trim()
    .refine((v) => !Number.isNaN(Number(v)) && Number(v) >= 500, {
      message: "Minimum deposit is ₦500",
    })
    .refine((v) => Number(v) <= 5000000, {
      message: "Maximum single deposit is ₦5,000,000",
    }),
});

export const withdrawWalletSchema = z.object({
  bankCode: z.string().min(1, "Select a destination bank"),
  accountNumber: z
    .string()
    .trim()
    .regex(/^\d{10}$/, "Enter a valid 10-digit NUBAN account number"),
  amountNgn: z
    .string()
    .trim()
    .refine((v) => !Number.isNaN(Number(v)) && Number(v) >= 1000, {
      message: "Minimum withdrawal is ₦1,000",
    })
    .refine((v) => Number(v) <= 5000000, {
      message: "Maximum withdrawal is ₦5,000,000",
    }),
});

export const p2pTransferSchema = z.object({
  recipient: z
    .string()
    .trim()
    .min(3, "Enter a @username or email")
    .refine(
      (v) => /^@?[a-z0-9]{3,20}$/i.test(v) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
      "Enter a valid @username or email address",
    ),
  amountNgn: z
    .string()
    .trim()
    .refine((v) => !Number.isNaN(Number(v)) && Number(v) >= 100, {
      message: "Minimum P2P transfer is ₦100",
    })
    .refine((v) => Number(v) <= 500000, {
      message: "Maximum P2P transfer is ₦500,000",
    }),
  note: z.string().trim().max(80, "Note must be 80 characters or fewer").optional(),
});
