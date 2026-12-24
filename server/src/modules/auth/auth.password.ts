import argon2 from 'argon2';

export const hashSecret = (value: string): Promise<string> =>
  argon2.hash(value, { type: argon2.argon2id });

let dummyHash: Promise<string> | undefined;

/**
 * Checks a password. With no stored hash (the email is unknown) it still spends the same time
 * verifying against a throwaway hash, so response time does not tell an attacker which emails exist.
 */
export async function verifySecret(
  hash: string | undefined,
  value: string
): Promise<boolean> {
  try {
    if (hash === undefined) {
      dummyHash ??= hashSecret('not-a-real-password');
      await argon2.verify(await dummyHash, value);
      return false;
    }
    return await argon2.verify(hash, value);
  } catch {
    // A malformed hash (a deleted account's placeholder) is simply "no".
    return false;
  }
}
