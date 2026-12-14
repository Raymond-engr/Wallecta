import type { z } from 'zod';
import { logger } from '../../config/logger';
import { prisma } from '../../config/prisma';

// Short cache: settings are read on hot paths, and a limit change may take this long to show.
const CACHE_MS = 10_000;
const cache = new Map<string, { value: unknown; expiresAt: number }>();

export function clearSettingsCache(): void {
  cache.clear();
}

/** Reads a SystemSetting. A missing or malformed row gives `fallback`, never an error. */
export async function getSetting<T>(
  key: string,
  schema: z.ZodType<T>,
  fallback: T
): Promise<T> {
  const hit = cache.get(key);
  if (hit && hit.expiresAt > Date.now()) return hit.value as T;

  const row = await prisma.systemSetting.findUnique({ where: { key } });
  let value = fallback;
  if (row) {
    const parsed = schema.safeParse(row.value);
    if (parsed.success) value = parsed.data;
    else logger.warn('System setting is malformed, using fallback', { key });
  }
  cache.set(key, { value, expiresAt: Date.now() + CACHE_MS });
  return value;
}
