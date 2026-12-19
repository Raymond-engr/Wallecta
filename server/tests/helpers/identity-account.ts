import { prisma } from '../../src/config/prisma';
import { Prisma } from '../../src/generated/prisma/client';
import { fakeEmail } from '../../src/providers';
import { call, dataOf, loginAs, makeUser } from './identity';

// Shared by the account deletion and review-sandbox tests.
export const PIN = '482916';

const D = (value: string) => new Prisma.Decimal(value);

type Held = Partial<
  Record<'available' | 'restricted' | 'bonus' | 'locked', string>
>;

/** What the wallet's `getBalances` returns, with zero for whatever is not named. */
export const balances = (held: Held = {}) => ({
  available: D(held.available ?? '0'),
  restricted: D(held.restricted ?? '0'),
  bonus: D(held.bonus ?? '0'),
  locked: D(held.locked ?? '0'),
});

/** A signed-in person with a PIN, a saved beneficiary and a real session. */
export async function signedIn(overrides: Parameters<typeof makeUser>[0] = {}) {
  const user = await makeUser({ pin: PIN, ...overrides });
  const { res, device } = await loginAs(user);
  await prisma.savedBeneficiary.create({
    data: {
      userId: user.id,
      category: 'BANK',
      label: 'Mum',
      identifier: '0123456789',
      providerCode: '058',
    },
  });
  fakeEmail.outbox.length = 0; // the new-device code mailed during login is not what these tests look at
  return {
    user,
    device,
    token: dataOf<{ accessToken: string }>(res).accessToken,
  };
}

/** `DELETE /account`. A null PIN sends no PIN header at all. */
export const del = (
  token: string,
  pin: string | null = PIN,
  body: object = { confirmation: 'DELETE' }
) =>
  call('delete', '/account', {
    token,
    headers: pin ? { 'x-transaction-pin': pin } : {},
  }).send(body);
