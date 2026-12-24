import { randomBytes, randomUUID } from 'node:crypto';
import { AppError } from '../../common/errors';
import { decrypt, encrypt, keyedHash } from '../../common/utils/crypto';
import { env } from '../../config/env';
import { redis } from '../../config/redis';

// Redis layout (CONTRACTS section 6: a session is live while `session:<sid>` exists):
//   session:<sid>              JSON { userId, surface, createdAt }, TTL = refresh lifetime, renewed on rotation
//   sessions:user:<userId>     set of live session ids, so "revoke everything" can find them; its
//                              TTL is renewed with the session on every rotation, or a session kept
//                              alive by refreshing would outlive the index and survive a password reset
//   refresh:<hash>             JSON { sid, userId, status: active | rotated }, hash = keyed hash of the token
//   refresh-grace:<oldHash>    the successor token, encrypted, for REFRESH_GRACE_SECONDS after a rotation

export type Surface = 'web' | 'mobile';

const sessionTtl = () => env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60;
const sessionKey = (sid: string) => `session:${sid}`;
const userSessionsKey = (userId: string) => `sessions:user:${userId}`;
const refreshKey = (hash: string) => `refresh:${hash}`;
const graceKey = (hash: string) => `refresh-grace:${hash}`;

const hashToken = (token: string) => keyedHash('refresh-token', token);
// 256 bits, base64url: 43 characters.
const newToken = () => randomBytes(32).toString('base64url');

const unauthorized = () =>
  new AppError('UNAUTHORIZED', 'Your session has expired. Sign in again');

export type NewSession = { sessionId: string; refreshToken: string };

export async function createSession(
  userId: string,
  surface: Surface
): Promise<NewSession> {
  const sessionId = randomUUID();
  const refreshToken = newToken();
  const ttl = sessionTtl();
  await redis
    .multi()
    .set(
      sessionKey(sessionId),
      JSON.stringify({ userId, surface, createdAt: new Date().toISOString() }),
      'EX',
      ttl
    )
    .sadd(userSessionsKey(userId), sessionId)
    .expire(userSessionsKey(userId), ttl)
    .set(
      refreshKey(hashToken(refreshToken)),
      JSON.stringify({ sid: sessionId, userId, status: 'active' }),
      'EX',
      ttl
    )
    .exec();
  return { sessionId, refreshToken };
}

// One atomic step, so two parallel refreshes with the same token cannot both "win" and a loser
// never sees a half-written rotation. Returns [outcome, sid, userId, graceCipher?].
// KEYS: old refresh record, new refresh record, grace key, session key, the user's session index.
// ARGV: session ttl, grace seconds, encrypted new token.
const ROTATE_SCRIPT = `
local raw = redis.call('GET', KEYS[1])
if not raw then return {'missing'} end
local rec = cjson.decode(raw)
if rec.status == 'rotated' then
  local grace = redis.call('GET', KEYS[3])
  if grace then return {'grace', rec.sid, rec.userId, grace} end
  return {'reused', rec.sid, rec.userId}
end
if redis.call('EXISTS', KEYS[4]) == 0 then return {'dead', rec.sid, rec.userId} end
rec.status = 'rotated'
redis.call('SET', KEYS[1], cjson.encode(rec), 'KEEPTTL')
redis.call('SET', KEYS[2], cjson.encode({sid = rec.sid, userId = rec.userId, status = 'active'}), 'EX', ARGV[1])
redis.call('SET', KEYS[3], ARGV[3], 'EX', ARGV[2])
redis.call('EXPIRE', KEYS[4], ARGV[1])
-- The index must live as long as the session. SADD also rebuilds it for a session whose index
-- had already lapsed, so "sign out everywhere" reaches it from the next refresh on.
redis.call('SADD', KEYS[5], rec.sid)
redis.call('EXPIRE', KEYS[5], ARGV[1])
return {'rotated', rec.sid, rec.userId}
`;

export type Rotation = {
  sessionId: string;
  userId: string;
  refreshToken: string;
};

/**
 * Swaps a refresh token for a new one. A token used again inside the grace window (parallel
 * requests from one client) gets the same successor back. A token used after the window means it
 * leaked or was replayed: the whole session is revoked.
 */
export async function rotateRefreshToken(presented: string): Promise<Rotation> {
  const oldHash = hashToken(presented);
  const fresh = newToken();
  const freshHash = hashToken(fresh);
  const ttl = sessionTtl();

  // The session key is only known from the record, so read it first. A wrong guess is harmless:
  // the script re-reads the record and the session key itself.
  const peek = await redis.get(refreshKey(oldHash));
  if (!peek) throw unauthorized();
  const { sid, userId: owner } = JSON.parse(peek) as {
    sid: string;
    userId: string;
  };

  const result = (await redis.eval(
    ROTATE_SCRIPT,
    5,
    refreshKey(oldHash),
    refreshKey(freshHash),
    graceKey(oldHash),
    sessionKey(sid),
    userSessionsKey(owner),
    String(ttl),
    String(env.REFRESH_GRACE_SECONDS),
    encrypt(fresh, oldHash)
  )) as [string, string?, string?, string?];

  const [outcome, sessionId, userId, cipher] = result;
  if (outcome === 'rotated' && sessionId && userId)
    return { sessionId, userId, refreshToken: fresh };
  if (outcome === 'grace' && sessionId && userId && cipher)
    return { sessionId, userId, refreshToken: decrypt(cipher, oldHash) };
  if (outcome === 'reused' && sessionId) await revokeSession(sessionId);
  throw unauthorized();
}

/** The session a refresh token belongs to, without rotating it (logout). */
export async function sessionOfRefreshToken(
  token: string
): Promise<string | null> {
  const raw = await redis.get(refreshKey(hashToken(token)));
  return raw ? (JSON.parse(raw) as { sid: string }).sid : null;
}

/** Session values are JSON written here; anything else (a hand-made key) just has no user to unlink. */
function userOf(raw: string | null): string | undefined {
  if (!raw) return undefined;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed === 'object' && parsed !== null && 'userId' in parsed)
      return String(parsed.userId);
  } catch {
    // not ours
  }
  return undefined;
}

export async function revokeSession(sessionId: string): Promise<void> {
  const userId = userOf(await redis.get(sessionKey(sessionId)));
  const pipeline = redis.multi().del(sessionKey(sessionId));
  if (userId) pipeline.srem(userSessionsKey(userId), sessionId);
  await pipeline.exec();
}

/** Logout everywhere: password reset and account deletion. Refresh tokens die with their session. */
export async function revokeAllSessions(userId: string): Promise<void> {
  const sessionIds = await redis.smembers(userSessionsKey(userId));
  const pipeline = redis.multi();
  for (const sessionId of sessionIds) pipeline.del(sessionKey(sessionId));
  pipeline.del(userSessionsKey(userId));
  await pipeline.exec();
}
