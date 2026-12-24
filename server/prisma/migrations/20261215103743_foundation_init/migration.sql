-- CreateEnum
CREATE TYPE "bill_type" AS ENUM ('AIRTIME', 'DATA', 'ELECTRICITY', 'CABLE', 'BETTING', 'EXAM_PIN', 'INTL_AIRTIME');

-- CreateEnum
CREATE TYPE "virtual_card_brand" AS ENUM ('MASTERCARD', 'VISA');

-- CreateEnum
CREATE TYPE "currency" AS ENUM ('USD', 'NGN');

-- CreateEnum
CREATE TYPE "virtual_card_status" AS ENUM ('ACTIVE', 'FROZEN', 'TERMINATED');

-- CreateEnum
CREATE TYPE "crypto_side" AS ENUM ('BUY', 'SELL');

-- CreateEnum
CREATE TYPE "crypto_asset" AS ENUM ('USDT', 'USDC', 'BTC', 'SOL');

-- CreateEnum
CREATE TYPE "crypto_network" AS ENUM ('TRC20', 'BEP20', 'SOL', 'POLYGON', 'BTC');

-- CreateEnum
CREATE TYPE "crypto_trade_status" AS ENUM ('QUOTED', 'PENDING', 'PROCESSING', 'SUCCESS', 'FAILED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "flight_trip_type" AS ENUM ('ONE_WAY', 'ROUND_TRIP');

-- CreateEnum
CREATE TYPE "card_country" AS ENUM ('US', 'UK', 'CA', 'EU');

-- CreateEnum
CREATE TYPE "gift_card_type" AS ENUM ('ECODE', 'PHYSICAL');

-- CreateEnum
CREATE TYPE "gift_card_direction" AS ENUM ('BUY', 'SELL');

-- CreateEnum
CREATE TYPE "payout_destination" AS ENUM ('WALLET', 'BANK');

-- CreateEnum
CREATE TYPE "kyc_id_type" AS ENUM ('NIN', 'BVN', 'PASSPORT', 'DRIVERS_LICENSE');

-- CreateEnum
CREATE TYPE "kyc_provider" AS ENUM ('PREMBLY', 'DOJAH');

-- CreateEnum
CREATE TYPE "kyc_status" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED');

-- CreateEnum
CREATE TYPE "push_platform" AS ENUM ('IOS', 'ANDROID', 'WEB');

-- CreateEnum
CREATE TYPE "order_status" AS ENUM ('PENDING', 'PROCESSING', 'SUCCESS', 'FAILED');

-- CreateEnum
CREATE TYPE "idempotency_status" AS ENUM ('IN_PROGRESS', 'COMPLETED');

-- CreateEnum
CREATE TYPE "webhook_provider" AS ENUM ('PAYSTACK', 'VTUNG', 'FLEEXA', 'TIQWA', 'MAPLERAD', 'YELLOWCARD');

-- CreateEnum
CREATE TYPE "webhook_status" AS ENUM ('RECEIVED', 'PROCESSED', 'IGNORED', 'FAILED');

-- CreateEnum
CREATE TYPE "support_ticket_type" AS ENUM ('FLIGHT_MODIFICATION', 'REFUND', 'OTHER');

-- CreateEnum
CREATE TYPE "support_ticket_status" AS ENUM ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "role" AS ENUM ('USER', 'SUPER_ADMIN', 'FINANCE_OPS', 'KYC_SUPPORT');

-- CreateEnum
CREATE TYPE "beneficiary_category" AS ENUM ('AIRTIME', 'DATA', 'ELECTRICITY', 'CABLE', 'BETTING', 'BANK', 'WALLECTA_TAG');

-- CreateEnum
CREATE TYPE "transaction_direction" AS ENUM ('CREDIT', 'DEBIT');

-- CreateEnum
CREATE TYPE "transaction_category" AS ENUM ('DEPOSIT', 'WITHDRAWAL', 'P2P', 'BILLS', 'GIFTCARD', 'ESIM', 'FLIGHT', 'CARD', 'CRYPTO', 'REFERRAL', 'ADJUSTMENT');

-- CreateEnum
CREATE TYPE "transaction_status" AS ENUM ('PENDING', 'PENDING_MANUAL_PAYOUT', 'PROCESSING', 'SUCCESS', 'FAILED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "ledger_direction" AS ENUM ('CREDIT', 'DEBIT');

-- CreateEnum
CREATE TYPE "ledger_bucket" AS ENUM ('AVAILABLE', 'RESTRICTED', 'BONUS', 'LOCKED');

-- CreateEnum
CREATE TYPE "ledger_category" AS ENUM ('DEPOSIT', 'WITHDRAWAL', 'P2P', 'HOLD', 'CAPTURE', 'RELEASE', 'REFUND', 'PAYOUT', 'FEE', 'REFERRAL_BONUS', 'ADJUSTMENT');

-- CreateEnum
CREATE TYPE "hold_status" AS ENUM ('HELD', 'CAPTURED', 'RELEASED');

-- CreateTable
CREATE TABLE "bill_orders" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "transaction_id" UUID NOT NULL,
    "bill_type" "bill_type" NOT NULL,
    "service_code" TEXT NOT NULL,
    "recipient" TEXT NOT NULL,
    "customer_name" TEXT,
    "plan_code" TEXT,
    "token_encrypted" TEXT,
    "provider_order_ref" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "bill_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "virtual_cards" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "provider_card_id" TEXT NOT NULL,
    "brand" "virtual_card_brand" NOT NULL,
    "currency" "currency" NOT NULL,
    "masked_pan" TEXT NOT NULL,
    "expiry_month" INTEGER NOT NULL,
    "expiry_year" INTEGER NOT NULL,
    "balance_usd" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "status" "virtual_card_status" NOT NULL DEFAULT 'ACTIVE',
    "consecutive_declines" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "virtual_cards_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "crypto_trades" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "transaction_id" UUID,
    "side" "crypto_side" NOT NULL,
    "asset" "crypto_asset" NOT NULL,
    "network" "crypto_network" NOT NULL,
    "crypto_amount" DECIMAL(24,8) NOT NULL,
    "rate_ngn_per_usd" DECIMAL(18,2) NOT NULL,
    "fiat_amount_ngn" DECIMAL(18,2) NOT NULL,
    "spread_ngn" DECIMAL(18,2) NOT NULL,
    "destination_wallet_address" TEXT,
    "deposit_address" TEXT,
    "tx_hash" TEXT,
    "quote_expires_at" TIMESTAMPTZ(3),
    "pricing_snapshot" JSONB,
    "status" "crypto_trade_status" NOT NULL DEFAULT 'QUOTED',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "crypto_trades_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "esim_orders" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "transaction_id" UUID NOT NULL,
    "country_code" TEXT NOT NULL,
    "plan_name" TEXT NOT NULL,
    "data_volume_mb" INTEGER NOT NULL,
    "validity_days" INTEGER NOT NULL,
    "price_ngn" DECIMAL(18,2) NOT NULL,
    "iccid" TEXT,
    "lpa_string" TEXT,
    "smdp_address" TEXT,
    "activation_code" TEXT,
    "qr_code_url" TEXT,
    "status" "order_status" NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "esim_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "flight_bookings" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "transaction_id" UUID NOT NULL,
    "trip_type" "flight_trip_type" NOT NULL,
    "origin_iata" TEXT NOT NULL,
    "destination_iata" TEXT NOT NULL,
    "departure_date" TIMESTAMPTZ(3) NOT NULL,
    "return_date" TIMESTAMPTZ(3),
    "airline_name" TEXT NOT NULL,
    "pnr_code" TEXT,
    "e_ticket_number" TEXT,
    "passengers_encrypted" TEXT NOT NULL,
    "base_fare_ngn" DECIMAL(18,2) NOT NULL,
    "markup_ngn" DECIMAL(18,2) NOT NULL,
    "total_ngn" DECIMAL(18,2) NOT NULL,
    "status" "order_status" NOT NULL DEFAULT 'PENDING',
    "ticket_pdf_url" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "flight_bookings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gift_card_rates" (
    "id" UUID NOT NULL,
    "brand" TEXT NOT NULL,
    "country" "card_country" NOT NULL,
    "card_type" "gift_card_type" NOT NULL,
    "min_usd" DECIMAL(18,2) NOT NULL,
    "max_usd" DECIMAL(18,2) NOT NULL,
    "wholesale_rate_ngn" DECIMAL(18,2) NOT NULL,
    "user_rate_ngn" DECIMAL(18,2) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "gift_card_rates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gift_card_orders" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "transaction_id" UUID NOT NULL,
    "direction" "gift_card_direction" NOT NULL,
    "brand" TEXT NOT NULL,
    "country" "card_country" NOT NULL,
    "card_type" "gift_card_type" NOT NULL,
    "amount_usd" DECIMAL(18,2) NOT NULL,
    "applied_rate_ngn" DECIMAL(18,2) NOT NULL,
    "payout_ngn" DECIMAL(18,2),
    "payout_destination" "payout_destination",
    "bank_details" JSONB,
    "code_encrypted" TEXT,
    "pin_encrypted" TEXT,
    "code_hash" TEXT,
    "image_urls" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "status" "order_status" NOT NULL DEFAULT 'PENDING',
    "provider_order_ref" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "gift_card_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kyc_verifications" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "tier" INTEGER NOT NULL,
    "id_type" "kyc_id_type" NOT NULL,
    "id_number_encrypted" TEXT NOT NULL,
    "id_number_hash" TEXT NOT NULL,
    "selfie_url" TEXT,
    "document_url" TEXT,
    "provider" "kyc_provider" NOT NULL,
    "provider_ref" TEXT,
    "status" "kyc_status" NOT NULL DEFAULT 'PENDING',
    "rejection_reason" TEXT,
    "reviewed_by_id" UUID,
    "reviewed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "kyc_verifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "push_tokens" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "token" TEXT NOT NULL,
    "platform" "push_platform" NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "last_seen_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "push_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "data" JSONB,
    "read_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "idempotency_keys" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "route" TEXT NOT NULL,
    "request_hash" TEXT NOT NULL,
    "status" "idempotency_status" NOT NULL DEFAULT 'IN_PROGRESS',
    "response_status" INTEGER,
    "response_body_encrypted" TEXT,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "idempotency_keys_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "webhook_events" (
    "id" UUID NOT NULL,
    "provider" "webhook_provider" NOT NULL,
    "event_id" TEXT NOT NULL,
    "event_type" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "status" "webhook_status" NOT NULL DEFAULT 'RECEIVED',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "last_error" TEXT,
    "processed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "webhook_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL,
    "actor_id" UUID NOT NULL,
    "action" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "reason" TEXT,
    "before" JSONB,
    "after" JSONB,
    "ip" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "system_settings" (
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "updated_by_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "system_settings_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "support_tickets" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "type" "support_ticket_type" NOT NULL,
    "transaction_id" UUID,
    "flight_booking_id" UUID,
    "status" "support_ticket_status" NOT NULL DEFAULT 'OPEN',
    "message" TEXT NOT NULL,
    "resolution" TEXT,
    "handled_by_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "support_tickets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "first_name" TEXT NOT NULL,
    "last_name" TEXT NOT NULL,
    "date_of_birth" DATE,
    "password_hash" TEXT NOT NULL,
    "pin_hash" TEXT,
    "pin_failed_attempts" INTEGER NOT NULL DEFAULT 0,
    "pin_locked_until" TIMESTAMPTZ(3),
    "role" "role" NOT NULL DEFAULT 'USER',
    "kyc_tier" INTEGER NOT NULL DEFAULT 0,
    "referral_code" TEXT NOT NULL,
    "referred_by_id" UUID,
    "email_verified_at" TIMESTAMPTZ(3),
    "is_review_sandbox" BOOLEAN NOT NULL DEFAULT false,
    "is_suspended" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "saved_beneficiaries" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "category" "beneficiary_category" NOT NULL,
    "label" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "provider_code" TEXT NOT NULL DEFAULT '',
    "metadata" JSONB,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "saved_beneficiaries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wallets" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'NGN',
    "available_balance" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "restricted_balance" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "bonus_balance" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "locked_balance" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "wallets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transactions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "reference" TEXT NOT NULL,
    "idempotency_key" TEXT,
    "direction" "transaction_direction" NOT NULL,
    "category" "transaction_category" NOT NULL,
    "status" "transaction_status" NOT NULL DEFAULT 'PENDING',
    "amount_ngn" DECIMAL(18,2) NOT NULL,
    "fee_ngn" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "profit_spread_ngn" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "cost_ngn" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "pricing_snapshot" JSONB,
    "provider_name" TEXT,
    "provider_ref" TEXT,
    "counterparty_user_id" UUID,
    "receipt_url" TEXT,
    "failure_reason" TEXT,
    "needs_review" BOOLEAN NOT NULL DEFAULT false,
    "review_reason" TEXT,
    "requery_count" INTEGER NOT NULL DEFAULT 0,
    "next_requery_at" TIMESTAMPTZ(3),
    "settled_at" TIMESTAMPTZ(3),
    "metadata" JSONB,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ledger_entries" (
    "id" UUID NOT NULL,
    "wallet_id" UUID NOT NULL,
    "transaction_id" UUID,
    "direction" "ledger_direction" NOT NULL,
    "bucket" "ledger_bucket" NOT NULL,
    "amount" DECIMAL(18,2) NOT NULL,
    "balance_before" DECIMAL(18,2) NOT NULL,
    "balance_after" DECIMAL(18,2) NOT NULL,
    "category" "ledger_category" NOT NULL,
    "idempotency_key" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "metadata" JSONB,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ledger_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wallet_holds" (
    "id" UUID NOT NULL,
    "transaction_id" UUID NOT NULL,
    "wallet_id" UUID NOT NULL,
    "amount" DECIMAL(18,2) NOT NULL,
    "from_available" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "from_restricted" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "from_bonus" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "status" "hold_status" NOT NULL DEFAULT 'HELD',
    "captured_at" TIMESTAMPTZ(3),
    "released_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "wallet_holds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "withdrawals" (
    "id" UUID NOT NULL,
    "transaction_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "bank_code" TEXT NOT NULL,
    "bank_name" TEXT NOT NULL,
    "account_number" TEXT NOT NULL,
    "account_name" TEXT NOT NULL,
    "recipient_code" TEXT,
    "approved_by_id" UUID,
    "approved_at" TIMESTAMPTZ(3),
    "rejected_reason" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "withdrawals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "virtual_bank_accounts" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "bank_name" TEXT NOT NULL,
    "account_number" TEXT NOT NULL,
    "account_name" TEXT NOT NULL,
    "provider_ref" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "virtual_bank_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "bill_orders_user_id_created_at_idx" ON "bill_orders"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "bill_orders_provider_order_ref_idx" ON "bill_orders"("provider_order_ref");

-- CreateIndex
CREATE UNIQUE INDEX "bill_orders_transaction_id_key" ON "bill_orders"("transaction_id");

-- CreateIndex
CREATE UNIQUE INDEX "virtual_cards_provider_card_id_key" ON "virtual_cards"("provider_card_id");

-- CreateIndex
CREATE INDEX "virtual_cards_user_id_status_idx" ON "virtual_cards"("user_id", "status");

-- CreateIndex
CREATE INDEX "crypto_trades_user_id_created_at_idx" ON "crypto_trades"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "crypto_trades_tx_hash_idx" ON "crypto_trades"("tx_hash");

-- CreateIndex
CREATE INDEX "crypto_trades_deposit_address_idx" ON "crypto_trades"("deposit_address");

-- CreateIndex
CREATE INDEX "crypto_trades_status_quote_expires_at_idx" ON "crypto_trades"("status", "quote_expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "crypto_trades_transaction_id_key" ON "crypto_trades"("transaction_id");

-- CreateIndex
CREATE INDEX "esim_orders_user_id_created_at_idx" ON "esim_orders"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "esim_orders_iccid_idx" ON "esim_orders"("iccid");

-- CreateIndex
CREATE UNIQUE INDEX "esim_orders_transaction_id_key" ON "esim_orders"("transaction_id");

-- CreateIndex
CREATE INDEX "flight_bookings_user_id_created_at_idx" ON "flight_bookings"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "flight_bookings_pnr_code_idx" ON "flight_bookings"("pnr_code");

-- CreateIndex
CREATE INDEX "flight_bookings_status_created_at_idx" ON "flight_bookings"("status", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "flight_bookings_transaction_id_key" ON "flight_bookings"("transaction_id");

-- CreateIndex
CREATE INDEX "gift_card_rates_is_active_idx" ON "gift_card_rates"("is_active");

-- CreateIndex
CREATE UNIQUE INDEX "gift_card_rates_brand_country_card_type_key" ON "gift_card_rates"("brand", "country", "card_type");

-- CreateIndex
CREATE INDEX "gift_card_orders_user_id_created_at_idx" ON "gift_card_orders"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "gift_card_orders_code_hash_idx" ON "gift_card_orders"("code_hash");

-- CreateIndex
CREATE INDEX "gift_card_orders_status_created_at_idx" ON "gift_card_orders"("status", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "gift_card_orders_transaction_id_key" ON "gift_card_orders"("transaction_id");

-- CreateIndex
CREATE INDEX "kyc_verifications_user_id_tier_idx" ON "kyc_verifications"("user_id", "tier");

-- CreateIndex
CREATE INDEX "kyc_verifications_status_created_at_idx" ON "kyc_verifications"("status", "created_at");

-- CreateIndex
CREATE INDEX "kyc_verifications_id_type_id_number_hash_idx" ON "kyc_verifications"("id_type", "id_number_hash");

-- CreateIndex
CREATE INDEX "kyc_verifications_reviewed_by_id_idx" ON "kyc_verifications"("reviewed_by_id");

-- CreateIndex
CREATE UNIQUE INDEX "push_tokens_token_key" ON "push_tokens"("token");

-- CreateIndex
CREATE INDEX "push_tokens_user_id_is_active_idx" ON "push_tokens"("user_id", "is_active");

-- CreateIndex
CREATE INDEX "notifications_user_id_created_at_idx" ON "notifications"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "notifications_user_id_read_at_idx" ON "notifications"("user_id", "read_at");

-- CreateIndex
CREATE INDEX "idempotency_keys_expires_at_idx" ON "idempotency_keys"("expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "idempotency_keys_user_id_key_key" ON "idempotency_keys"("user_id", "key");

-- CreateIndex
CREATE INDEX "webhook_events_status_created_at_idx" ON "webhook_events"("status", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "webhook_events_provider_event_id_key" ON "webhook_events"("provider", "event_id");

-- CreateIndex
CREATE INDEX "audit_logs_entity_type_entity_id_idx" ON "audit_logs"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "audit_logs_actor_id_created_at_idx" ON "audit_logs"("actor_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_action_created_at_idx" ON "audit_logs"("action", "created_at");

-- CreateIndex
CREATE INDEX "system_settings_updated_by_id_idx" ON "system_settings"("updated_by_id");

-- CreateIndex
CREATE INDEX "support_tickets_user_id_created_at_idx" ON "support_tickets"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "support_tickets_status_created_at_idx" ON "support_tickets"("status", "created_at");

-- CreateIndex
CREATE INDEX "support_tickets_transaction_id_idx" ON "support_tickets"("transaction_id");

-- CreateIndex
CREATE INDEX "support_tickets_flight_booking_id_idx" ON "support_tickets"("flight_booking_id");

-- CreateIndex
CREATE INDEX "support_tickets_handled_by_id_idx" ON "support_tickets"("handled_by_id");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");

-- CreateIndex
CREATE UNIQUE INDEX "users_phone_key" ON "users"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "users_referral_code_key" ON "users"("referral_code");

-- CreateIndex
CREATE INDEX "users_referred_by_id_idx" ON "users"("referred_by_id");

-- CreateIndex
CREATE INDEX "users_role_idx" ON "users"("role");

-- CreateIndex
CREATE UNIQUE INDEX "saved_beneficiaries_user_id_category_identifier_provider_co_key" ON "saved_beneficiaries"("user_id", "category", "identifier", "provider_code");

-- CreateIndex
CREATE UNIQUE INDEX "wallets_user_id_key" ON "wallets"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "transactions_reference_key" ON "transactions"("reference");

-- CreateIndex
CREATE INDEX "transactions_user_id_created_at_idx" ON "transactions"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "transactions_status_next_requery_at_idx" ON "transactions"("status", "next_requery_at");

-- CreateIndex
CREATE INDEX "transactions_provider_ref_idx" ON "transactions"("provider_ref");

-- CreateIndex
CREATE INDEX "transactions_counterparty_user_id_idx" ON "transactions"("counterparty_user_id");

-- CreateIndex
CREATE INDEX "transactions_needs_review_created_at_idx" ON "transactions"("needs_review", "created_at");

-- CreateIndex
CREATE INDEX "transactions_category_status_idx" ON "transactions"("category", "status");

-- CreateIndex
CREATE UNIQUE INDEX "transactions_user_id_idempotency_key_key" ON "transactions"("user_id", "idempotency_key");

-- CreateIndex
CREATE UNIQUE INDEX "ledger_entries_idempotency_key_key" ON "ledger_entries"("idempotency_key");

-- CreateIndex
CREATE INDEX "ledger_entries_wallet_id_created_at_idx" ON "ledger_entries"("wallet_id", "created_at");

-- CreateIndex
CREATE INDEX "ledger_entries_wallet_id_bucket_idx" ON "ledger_entries"("wallet_id", "bucket");

-- CreateIndex
CREATE INDEX "ledger_entries_transaction_id_idx" ON "ledger_entries"("transaction_id");

-- CreateIndex
CREATE INDEX "wallet_holds_wallet_id_status_idx" ON "wallet_holds"("wallet_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "wallet_holds_transaction_id_key" ON "wallet_holds"("transaction_id");

-- CreateIndex
CREATE INDEX "withdrawals_user_id_created_at_idx" ON "withdrawals"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "withdrawals_approved_by_id_idx" ON "withdrawals"("approved_by_id");

-- CreateIndex
CREATE UNIQUE INDEX "withdrawals_transaction_id_key" ON "withdrawals"("transaction_id");

-- CreateIndex
CREATE UNIQUE INDEX "virtual_bank_accounts_account_number_key" ON "virtual_bank_accounts"("account_number");

-- CreateIndex
CREATE INDEX "virtual_bank_accounts_user_id_idx" ON "virtual_bank_accounts"("user_id");

-- CreateIndex
CREATE INDEX "virtual_bank_accounts_provider_ref_idx" ON "virtual_bank_accounts"("provider_ref");

-- AddForeignKey
ALTER TABLE "bill_orders" ADD CONSTRAINT "bill_orders_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_orders" ADD CONSTRAINT "bill_orders_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "virtual_cards" ADD CONSTRAINT "virtual_cards_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crypto_trades" ADD CONSTRAINT "crypto_trades_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crypto_trades" ADD CONSTRAINT "crypto_trades_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "esim_orders" ADD CONSTRAINT "esim_orders_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "esim_orders" ADD CONSTRAINT "esim_orders_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flight_bookings" ADD CONSTRAINT "flight_bookings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flight_bookings" ADD CONSTRAINT "flight_bookings_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gift_card_orders" ADD CONSTRAINT "gift_card_orders_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gift_card_orders" ADD CONSTRAINT "gift_card_orders_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kyc_verifications" ADD CONSTRAINT "kyc_verifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kyc_verifications" ADD CONSTRAINT "kyc_verifications_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "push_tokens" ADD CONSTRAINT "push_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "idempotency_keys" ADD CONSTRAINT "idempotency_keys_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "system_settings" ADD CONSTRAINT "system_settings_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support_tickets" ADD CONSTRAINT "support_tickets_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support_tickets" ADD CONSTRAINT "support_tickets_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support_tickets" ADD CONSTRAINT "support_tickets_flight_booking_id_fkey" FOREIGN KEY ("flight_booking_id") REFERENCES "flight_bookings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support_tickets" ADD CONSTRAINT "support_tickets_handled_by_id_fkey" FOREIGN KEY ("handled_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_referred_by_id_fkey" FOREIGN KEY ("referred_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_beneficiaries" ADD CONSTRAINT "saved_beneficiaries_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wallets" ADD CONSTRAINT "wallets_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_counterparty_user_id_fkey" FOREIGN KEY ("counterparty_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_wallet_id_fkey" FOREIGN KEY ("wallet_id") REFERENCES "wallets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wallet_holds" ADD CONSTRAINT "wallet_holds_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wallet_holds" ADD CONSTRAINT "wallet_holds_wallet_id_fkey" FOREIGN KEY ("wallet_id") REFERENCES "wallets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "withdrawals" ADD CONSTRAINT "withdrawals_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "withdrawals" ADD CONSTRAINT "withdrawals_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "withdrawals" ADD CONSTRAINT "withdrawals_approved_by_id_fkey" FOREIGN KEY ("approved_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "virtual_bank_accounts" ADD CONSTRAINT "virtual_bank_accounts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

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
