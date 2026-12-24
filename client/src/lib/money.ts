import type { Money } from "@/types/api/common";

/**
 * Formats a decimal Money string (e.g. "204678.33") as "₦204,678.33" without float math.
 */
export function formatNaira(value: Money, { decimals = 2 }: { decimals?: number } = {}): string {
  const cleaned = value.trim();
  const negative = cleaned.startsWith("-");
  const unsigned = negative ? cleaned.slice(1) : cleaned;
  const [intPart = "0", fracPart = ""] = unsigned.split(".");
  const groupedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");

  if (decimals === 0) {
    return `${negative ? "-" : ""}₦${groupedInt}`;
  }

  const paddedFrac = (fracPart + "0".repeat(decimals)).slice(0, decimals);
  return `${negative ? "-" : ""}₦${groupedInt}.${paddedFrac}`;
}
