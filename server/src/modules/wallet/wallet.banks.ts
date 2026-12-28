import { z } from 'zod';
import { env } from '../../config/env';
import { redis } from '../../config/redis';
import { getPaymentsProvider } from '../../providers/payments';

const bankList = z.array(z.object({ name: z.string(), code: z.string() }));
const TTL_SECONDS = 60 * 60;

/** The bank list changes rarely and every payout needs a name from it, so it is kept for an hour. */
export async function listBanks(sandbox: boolean) {
  const key = `wallet:banks:${sandbox ? 'fake' : env.PROVIDERS_MODE}`;
  const cached = await redis.get(key);
  if (cached) {
    try {
      return bankList.parse(JSON.parse(cached));
    } catch {
      // A bad cache entry is rebuilt below.
    }
  }
  const banks = await getPaymentsProvider({ sandbox }).listBanks();
  await redis.set(key, JSON.stringify(banks), 'EX', TTL_SECONDS);
  return banks;
}

export async function bankNameFor(
  bankCode: string,
  sandbox: boolean
): Promise<string> {
  try {
    const banks = await listBanks(sandbox);
    return banks.find((b) => b.code === bankCode)?.name ?? `Bank ${bankCode}`;
  } catch {
    return `Bank ${bankCode}`;
  }
}
