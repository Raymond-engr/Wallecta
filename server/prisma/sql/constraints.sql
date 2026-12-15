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

-- users: emails and usernames are always stored lowercase, so the unique indexes
-- cannot be dodged with different capitalisation. The application lowercases first.
ALTER TABLE "users"
  ADD CONSTRAINT "users_email_lowercase" CHECK ("email" = lower("email")),
  ADD CONSTRAINT "users_username_lowercase" CHECK ("username" = lower("username"));

-- wallet: every ledger entry moves a positive amount. A zero leg is a bug in the caller.
ALTER TABLE "ledger_entries"
  ADD CONSTRAINT "ledger_entries_amount_positive" CHECK ("amount" > 0);

-- wallet: the ledger is append-only. Corrections are new entries, never edits.
-- Tests that must clean up can use TRUNCATE (it does not fire this trigger), or run
--   SET LOCAL wallecta.allow_ledger_mutation = 'on';
-- inside their own transaction. Application code must never set it.
CREATE OR REPLACE FUNCTION wallecta_block_ledger_mutation() RETURNS trigger AS $$
BEGIN
  IF current_setting('wallecta.allow_ledger_mutation', true) = 'on' THEN
    IF TG_OP = 'DELETE' THEN
      RETURN OLD;
    END IF;
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'ledger_entries is append-only: % is not allowed', TG_OP
    USING ERRCODE = 'restrict_violation';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "ledger_entries_append_only"
  BEFORE UPDATE OR DELETE ON "ledger_entries"
  FOR EACH ROW EXECUTE FUNCTION wallecta_block_ledger_mutation();
