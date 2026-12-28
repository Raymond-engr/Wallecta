import { keyedHash } from '../../common/utils/crypto';
import { redis } from '../../config/redis';

// Devices that passed an email code, per user: a sorted set of keyed hashes scored by last use.
// Redis only: if it is ever lost, the cost is one extra email code per device, not a lockout.
const MAX_DEVICES = 20;
const TTL_SECONDS = 180 * 24 * 60 * 60;

const devicesKey = (userId: string) => `devices:${userId}`;
const member = (userId: string, deviceId: string) =>
  keyedHash('device', `${userId}:${deviceId}`);

export async function isKnownDevice(
  userId: string,
  deviceId: string
): Promise<boolean> {
  const score = await redis.zscore(
    devicesKey(userId),
    member(userId, deviceId)
  );
  return score !== null;
}

export async function rememberDevice(
  userId: string,
  deviceId: string
): Promise<void> {
  await redis
    .multi()
    .zadd(devicesKey(userId), Date.now(), member(userId, deviceId))
    .zremrangebyrank(devicesKey(userId), 0, -(MAX_DEVICES + 1))
    .expire(devicesKey(userId), TTL_SECONDS)
    .exec();
}

/** After a password reset or an account deletion no device stays trusted. */
export async function forgetDevices(userId: string): Promise<void> {
  await redis.del(devicesKey(userId));
}
