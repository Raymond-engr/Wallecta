-- Constraints Prisma cannot express (CONTRACTS section 12, "SQL:" lines).
-- They are appended to the `foundation_init` migration. See docs/handoff/foundation.md.
-- Names are the ones Prisma maps in prisma/schema/*.prisma.

-- kyc: one verified account per government ID.
CREATE UNIQUE INDEX "kyc_verifications_verified_id_key"
  ON "kyc_verifications" ("id_type", "id_number_hash")
  WHERE "status" = 'VERIFIED';

-- wallet: a balance can never go negative, whatever the application code does.
ALTER TABLE "wallets"
  ADD CONSTRAINT "wallets_available_balance_non_negative" CHECK ("available_balance" >= 0),
  ADD CONSTRAINT "wallets_restricted_balance_non_negative" CHECK ("restricted_balance" >= 0),
  ADD CONSTRAINT "wallets_bonus_balance_non_negative" CHECK ("bonus_balance" >= 0),
  ADD CONSTRAINT "wallets_locked_balance_non_negative" CHECK ("locked_balance" >= 0);

-- giftcards: the same card code cannot be sold twice. A failed order does not
-- count, so the user can submit the code again.
CREATE UNIQUE INDEX "gift_card_orders_live_sell_code_key"
  ON "gift_card_orders" ("code_hash")
  WHERE "direction" = 'SELL' AND "status" <> 'FAILED';
