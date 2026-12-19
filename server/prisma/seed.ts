import { argon2id, hash } from 'argon2';
import { z } from 'zod';
import { env } from '../src/config/env';
import { logger } from '../src/config/logger';
import { disconnectPrisma, prisma } from '../src/config/prisma';
import { Prisma } from '../src/generated/prisma/client';

// Safe to run twice: everything is created only when missing, and nothing an
// admin has since edited (settings, rates, passwords) is overwritten.

const seedEnv = z.object({
  SEED_ADMIN_EMAIL: z.email(),
  SEED_ADMIN_PASSWORD: z.string().min(12),
  SEED_REVIEWER_EMAIL: z.email(),
  SEED_REVIEWER_PASSWORD: z.string().min(12),
  SEED_REVIEWER_PIN: z.string().regex(/^\d{4}$/),
});

// Money in JSON is a decimal string (DECISIONS D-06); rates are fractions.
const SETTINGS: Record<string, Prisma.InputJsonValue> = {
  // Withdrawals above this wait for a human (PRD 5).
  'wallet.autoPayoutLimitNgn': '200000.00',
  // Flights: flat per passenger on domestic routes; percentage with a cap on international (PRD 6.4).
  'flights.domesticMarkupNgn': '4000.00',
  'flights.internationalMarkupRate': '0.03',
  'flights.internationalMarkupCapNgn': '25000.00',
  // Daily limits by KYC tier (PRD 4.2). Tier 0 is the funding limit. Whether it
  // is per day or lifetime is open: DECISIONS D-11.
  'kyc.dailyLimitsNgn': {
    '0': '50000.00',
    '1': '500000.00',
    '2': '5000000.00',
  },
  // The least airtime the vendor sells, shown in GET /api/v1/config. Confirm against the vendor.
  'bills.minAirtimeNgn': '50.00',
  // Share of the platform margin credited to the referrer's bonus balance (PRD 5, DECISIONS D-13).
  'referral.bonusRateOfMargin': '0.20',
};

// PLACEHOLDERS, not prices (decision D-25): round numbers nobody mistakes for market rates.
// Never created in production. There the pricing helper (common/utils/pricing.ts) fails closed
// until an admin sets the real values, instead of charging a guessed rate. `spreadPercent` is in
// percent (2.00 means 2%); a PERCENT markup `value` is in percentage points; a FLAT one and `cap` are NGN.
const PRICING_PLACEHOLDERS: Record<string, Prisma.InputJsonValue> = {
  'pricing.fx.USD_NGN': { rate: '1500.00', spreadPercent: '2.00' },
  'pricing.fx.GBP_NGN': { rate: '2000.00', spreadPercent: '2.00' },
  'pricing.fx.EUR_NGN': { rate: '1700.00', spreadPercent: '2.00' },
  'pricing.markups.esim': { type: 'PERCENT', value: '15.00', cap: '5000.00' },
};

// Obviously fake and named as such. Never created in production.
const SAMPLE_RATES = [
  {
    brand: 'Apple (sample)',
    country: 'US',
    cardType: 'ECODE',
    minUsd: '10.00',
    maxUsd: '500.00',
    wholesaleRateNgn: '1250.00',
    userRateNgn: '1200.00',
  },
  {
    brand: 'Apple (sample)',
    country: 'UK',
    cardType: 'ECODE',
    minUsd: '10.00',
    maxUsd: '200.00',
    wholesaleRateNgn: '1500.00',
    userRateNgn: '1440.00',
  },
  {
    brand: 'Steam (sample)',
    country: 'US',
    cardType: 'ECODE',
    minUsd: '5.00',
    maxUsd: '100.00',
    wholesaleRateNgn: '1180.00',
    userRateNgn: '1130.00',
  },
  {
    brand: 'Amazon (sample)',
    country: 'US',
    cardType: 'ECODE',
    minUsd: '10.00',
    maxUsd: '500.00',
    wholesaleRateNgn: '1220.00',
    userRateNgn: '1170.00',
  },
] as const;

const REVIEWER_OPENING_BALANCE = new Prisma.Decimal('250000.00');
// Fixed so that a second run finds the same row. Not a real receipt reference.
const REVIEWER_OPENING_REFERENCE = 'WLT-00000000-SEED01';

type AccountSpec = {
  email: string;
  username: string;
  phone: string;
  firstName: string;
  lastName: string;
  referralCode: string;
  password: string;
  pin?: string;
  role: 'USER' | 'SUPER_ADMIN';
  kycTier: number;
  isReviewSandbox: boolean;
};

async function seedAccount(spec: AccountSpec): Promise<string> {
  const existing = await prisma.user.findUnique({
    where: { email: spec.email },
    select: { id: true },
  });
  // Hash only when creating: argon2 is slow on purpose.
  const passwordHash = existing
    ? ''
    : await hash(spec.password, { type: argon2id });
  const pinHash =
    existing || !spec.pin
      ? undefined
      : await hash(spec.pin, { type: argon2id });

  return prisma.$transaction(async (tx) => {
    const user =
      existing ??
      (await tx.user.create({
        data: {
          email: spec.email,
          username: spec.username,
          phone: spec.phone,
          firstName: spec.firstName,
          lastName: spec.lastName,
          referralCode: spec.referralCode,
          passwordHash,
          pinHash,
          role: spec.role,
          kycTier: spec.kycTier,
          isReviewSandbox: spec.isReviewSandbox,
          emailVerifiedAt: new Date(),
        },
        select: { id: true },
      }));
    await tx.wallet.upsert({
      where: { userId: user.id },
      update: {},
      create: { userId: user.id },
    });
    return user.id;
  });
}

// The one place outside the wallet module that writes a balance: the wallet
// module does not exist yet, and the ledger must agree with the cached balance
// from the first day. Locks, reads after the lock, then writes entry and balance.
async function seedOpeningBalance(userId: string): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const wallet = await tx.wallet.findUniqueOrThrow({
      where: { userId },
      select: { id: true },
    });
    const transaction = await tx.transaction.upsert({
      where: { reference: REVIEWER_OPENING_REFERENCE },
      update: {},
      create: {
        userId,
        reference: REVIEWER_OPENING_REFERENCE,
        direction: 'CREDIT',
        category: 'ADJUSTMENT',
        status: 'SUCCESS',
        amountNgn: REVIEWER_OPENING_BALANCE,
        providerName: 'seed',
        settledAt: new Date(),
        metadata: { seed: true },
      },
    });
    const idempotencyKey = `seed-opening-balance:${transaction.id}:AVAILABLE:CREDIT`;
    if (
      await tx.ledgerEntry.findUnique({
        where: { idempotencyKey },
        select: { id: true },
      })
    ) {
      return false;
    }

    await tx.$queryRaw`SELECT id FROM wallets WHERE id = ${wallet.id}::uuid FOR UPDATE`;
    const locked = await tx.wallet.findUniqueOrThrow({
      where: { id: wallet.id },
    });
    const balanceAfter = locked.availableBalance.plus(REVIEWER_OPENING_BALANCE);
    await tx.ledgerEntry.create({
      data: {
        walletId: wallet.id,
        transactionId: transaction.id,
        direction: 'CREDIT',
        bucket: 'AVAILABLE',
        amount: REVIEWER_OPENING_BALANCE,
        balanceBefore: locked.availableBalance,
        balanceAfter,
        category: 'ADJUSTMENT',
        idempotencyKey,
        description: 'Review sandbox opening balance (seed)',
        metadata: { seed: true },
      },
    });
    await tx.wallet.update({
      where: { id: wallet.id },
      data: { availableBalance: balanceAfter, version: { increment: 1 } },
    });
    return true;
  });
}

async function main(): Promise<void> {
  const parsed = seedEnv.safeParse(env);
  if (!parsed.success) {
    const names = [
      ...new Set(parsed.error.issues.map((issue) => String(issue.path[0]))),
    ];
    logger.error('Seed needs these variables (see .env.example)', { names });
    process.exitCode = 1;
    return;
  }
  const seed = parsed.data;

  for (const [key, value] of Object.entries(SETTINGS)) {
    await prisma.systemSetting.upsert({
      where: { key },
      update: {},
      create: { key, value },
    });
  }

  if (env.NODE_ENV === 'production') {
    logger.info(
      'Production: placeholder pricing settings are not created. Set pricing.fx.* and pricing.markups.* before launch'
    );
  } else {
    for (const [key, value] of Object.entries(PRICING_PLACEHOLDERS)) {
      await prisma.systemSetting.upsert({
        where: { key },
        update: {},
        create: { key, value },
      });
    }
  }

  if (env.NODE_ENV === 'production') {
    logger.info('Production: sample gift card rates are not created');
  } else {
    for (const rate of SAMPLE_RATES) {
      await prisma.giftCardRate.upsert({
        where: {
          brand_country_cardType: {
            brand: rate.brand,
            country: rate.country,
            cardType: rate.cardType,
          },
        },
        update: {},
        create: rate,
      });
    }
  }

  const adminId = await seedAccount({
    email: seed.SEED_ADMIN_EMAIL.toLowerCase(),
    username: 'admin',
    phone: '+2340000000001',
    firstName: 'Wallecta',
    lastName: 'Admin',
    referralCode: 'WLTADMIN',
    password: seed.SEED_ADMIN_PASSWORD,
    role: 'SUPER_ADMIN',
    kycTier: 0,
    isReviewSandbox: false,
  });

  const reviewerId = await seedAccount({
    email: seed.SEED_REVIEWER_EMAIL.toLowerCase(),
    username: 'reviewer',
    phone: '+2340000000002',
    firstName: 'App',
    lastName: 'Reviewer',
    referralCode: 'WLTREVW1',
    password: seed.SEED_REVIEWER_PASSWORD,
    pin: seed.SEED_REVIEWER_PIN,
    role: 'USER',
    kycTier: 2,
    isReviewSandbox: true,
  });
  const funded = await seedOpeningBalance(reviewerId);

  logger.info('Seed complete', {
    adminId,
    reviewerId,
    reviewerFundedNow: funded,
  });
}

main()
  .catch((error: unknown) => {
    logger.error('Seed failed', { error });
    process.exitCode = 1;
  })
  .finally(() => disconnectPrisma());
