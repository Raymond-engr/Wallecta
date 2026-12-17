import { env } from '../../config/env';

/** `https://Wallecta.com/` and `https://wallecta.com` are the same origin. */
export function normalizeOrigin(origin: string): string {
  return origin.trim().replace(/\/+$/, '').toLowerCase();
}

/** The origins allowed to call the API from a browser: CORS_ORIGINS plus the main web origin. */
export function allowedOrigins(): string[] {
  const listed = String(env.CORS_ORIGINS)
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean);
  return [...new Set([...listed, normalizeOrigin(env.WEB_MAIN_ORIGIN)])];
}

export function isAllowedOrigin(origin: string): boolean {
  return allowedOrigins().includes(normalizeOrigin(origin));
}
