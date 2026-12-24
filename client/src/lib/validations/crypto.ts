import { z } from "zod";
import type { CryptoAssetId, CryptoNetworkId } from "@/types/api/services";

export const CRYPTO_ASSET_NETWORKS: Record<CryptoAssetId, CryptoNetworkId[]> = {
  USDT: ["TRC-20", "BEP-20", "Solana"],
  USDC: ["BEP-20", "Polygon"],
  BTC: ["Bitcoin"],
  SOL: ["Solana"],
};

const NETWORK_ADDRESS_PATTERNS: Record<CryptoNetworkId, { regex: RegExp; hint: string }> = {
  "TRC-20": {
    regex: /^T[1-9A-HJ-NP-Za-km-z]{33}$/,
    hint: "Enter a valid TRC-20 address starting with T (34 characters)",
  },
  "BEP-20": {
    regex: /^0x[a-fA-F0-9]{40}$/,
    hint: "Enter a valid BEP-20 address starting with 0x (42 characters)",
  },
  Polygon: {
    regex: /^0x[a-fA-F0-9]{40}$/,
    hint: "Enter a valid Polygon address starting with 0x (42 characters)",
  },
  Solana: {
    regex: /^[1-9A-HJ-NP-Za-km-z]{32,44}$/,
    hint: "Enter a valid Solana wallet address (32 to 44 base58 characters)",
  },
  Bitcoin: {
    regex: /^(1[a-km-zA-HJ-NP-Z1-9]{25,34}|3[a-km-zA-HJ-NP-Z1-9]{25,34}|bc1[ac-hj-np-z02-9]{11,71})$/,
    hint: "Enter a valid Bitcoin address (starts with 1, 3, or bc1)",
  },
};

export function isValidAddressForNetwork(network: CryptoNetworkId, address: string): boolean {
  return NETWORK_ADDRESS_PATTERNS[network].regex.test(address.trim());
}

const assetField = z.enum(["USDT", "USDC", "BTC", "SOL"]);
const networkField = z.enum(["TRC-20", "BEP-20", "Solana", "Polygon", "Bitcoin"]);

export const buyCryptoSchema = z
  .object({
    asset: assetField,
    network: networkField,
    amountNgn: z
      .string()
      .trim()
      .min(1, "Enter an NGN amount")
      .refine(
        (v) => /^\d+(\.\d{1,2})?$/.test(v) && Number(v) >= 5000 && Number(v) <= 5000000,
        "Enter an amount between ₦5,000 and ₦5,000,000",
      ),
    walletAddress: z.string().trim().min(1, "Paste your external wallet address"),
  })
  .superRefine((data, ctx) => {
    if (!CRYPTO_ASSET_NETWORKS[data.asset].includes(data.network)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["network"],
        message: `${data.asset} is not supported on ${data.network}`,
      });
      return;
    }
    if (data.walletAddress.trim().length > 0 && !isValidAddressForNetwork(data.network, data.walletAddress)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["walletAddress"],
        message: NETWORK_ADDRESS_PATTERNS[data.network].hint,
      });
    }
  });

export const sellCryptoQuoteSchema = z
  .object({
    asset: assetField,
    network: networkField,
    cryptoAmount: z
      .string()
      .trim()
      .min(1, "Enter the crypto amount to sell")
      .refine((v) => /^\d+(\.\d{1,8})?$/.test(v) && Number(v) > 0, "Enter a valid positive amount"),
  })
  .superRefine((data, ctx) => {
    if (!CRYPTO_ASSET_NETWORKS[data.asset].includes(data.network)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["network"],
        message: `${data.asset} is not supported on ${data.network}`,
      });
    }
    const min = data.asset === "BTC" ? 0.0001 : data.asset === "SOL" ? 0.05 : 5;
    if (/^\d+(\.\d{1,8})?$/.test(data.cryptoAmount) && Number(data.cryptoAmount) < min) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["cryptoAmount"],
        message: `Minimum sell amount is ${min} ${data.asset}`,
      });
    }
  });

export const sellCryptoConfirmSchema = z
  .object({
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

export type BuyCryptoFormValues = z.infer<typeof buyCryptoSchema>;
export type SellCryptoQuoteFormValues = z.infer<typeof sellCryptoQuoteSchema>;
export type SellCryptoConfirmFormValues = z.infer<typeof sellCryptoConfirmSchema>;
