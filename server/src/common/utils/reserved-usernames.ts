/**
 * Names nobody may register (decision D-16). They stop tag impersonation in P2P: a user called
 * `support` or `wallecta` would look official. The seeded `admin` account is created by the seed,
 * not by registration, so it keeps its name. `GET /users/lookup` also hides every non-USER role.
 */
export const RESERVED_USERNAMES: readonly string[] = [
  'admin',
  'support',
  'wallecta',
  'help',
  'root',
  'staff',
  'system',
  'security',
  'billing',
  'team',
  'official',
];

const RESERVED = new Set(RESERVED_USERNAMES);

/**
 * True when `name` is reserved. Case and surrounding spaces do not matter, and a leading `@`
 * (the tag form shown to users) is ignored, so `@Admin` is as reserved as `admin`.
 */
export function isReservedUsername(name: string): boolean {
  const bare = name.trim().replace(/^@/, '').toLowerCase();
  return RESERVED.has(bare);
}
