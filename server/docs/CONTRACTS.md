# Shared contracts

Everything that more than one agent touches is declared here **before** it is built, so that
parallel work fits together. Changing anything here needs the owner's approval; propose it under
"Requests" in your handoff.

## 1. Ownership in the first phase

| Area | Owns |
|---|---|
| `foundation` | root config in `server/`, `prisma/**`, `prisma.config.ts`, `src/config/**`, `.github/workflows/server-ci.yml`, deletion of all legacy files |
| `platform-core` | `src/common/**`, `src/queues/**`, `src/sockets/**`, `src/providers/**`, `src/templates/**`, `src/modules/**` (skeletons and the webhook pipeline), `src/app.ts`, `src/server.ts`, `src/worker.ts`, `tests/**` |

After that, each module has its own agent, which owns `src/modules/<name>/**`, its
`prisma/schema/<name>.prisma`, and its vendor adapters under `src/providers/`.

## 2. Foundation exports

| File | Exports |
|---|---|
| `src/config/env.ts` | `env` (typed, validated, loads `.env`) |
| `src/config/features.ts` | `features`, type `FeatureName` |
| `src/config/logger.ts` | `logger` (winston, redacting) |
| `src/config/prisma.ts` | `prisma`, type `Tx = Prisma.TransactionClient`, `disconnectPrisma()` |
| `src/config/redis.ts` | `redis` (shared client), `createRedisConnection()` (new client, for BullMQ and socket.io), `disconnectRedis()` |

Prisma types come from `src/generated/prisma/client` (git-ignored).

## 3. Environment variables

| Group | Names | Required |
|---|---|---|
| Core | `NODE_ENV`, `PORT` (5000), `API_URL`, `WEB_MAIN_ORIGIN`, `CORS_ORIGINS` (comma list), `COOKIE_DOMAIN` (blank), `LOG_LEVEL` (info) | always |
| Data | `DATABASE_URL`, `REDIS_URL`, `TEST_DATABASE_URL`, `TEST_REDIS_URL` | test ones only for tests |
| Auth | `JWT_ACCESS_SECRET` (32+ chars), `ACCESS_TOKEN_TTL_SECONDS` (900), `REFRESH_TOKEN_TTL_DAYS` (30), `REFRESH_GRACE_SECONDS` (30) | always |
| Encryption | `ENCRYPTION_KEY` (32 bytes, base64), `BLIND_INDEX_KEY` (32 bytes, base64) | always |
| Flags | `FEATURE_DEDICATED_VIRTUAL_ACCOUNTS`, `FEATURE_AUTO_BANK_PAYOUTS`, `FEATURE_VIRTUAL_CARDS`, `FEATURE_CRYPTO_RAMP` | default `false` |
| Providers | `PROVIDERS_MODE` (`fake` or `live`) | always; `fake` is refused in production |
| Email | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` | live |
| Paystack | `PAYSTACK_SECRET_KEY`, `PAYSTACK_BASE_URL` (default) | live |
| KYC | `KYC_PROVIDER` (`prembly`, `dojah`), `PREMBLY_API_KEY`, `PREMBLY_APP_ID`, `DOJAH_APP_ID`, `DOJAH_SECRET_KEY` | live, chosen one |
| Services | `VTU_SECRET_KEY`, `VTU_WEBHOOK_SECRET`, `VTU_BASE_URL`, `RELOADLY_CLIENT_ID`, `RELOADLY_CLIENT_SECRET`, `FLEEXA_API_KEY`, `TIQWA_API_KEY` | live |
| Storage | `KYC_STORAGE_DIR` (`/var/lib/wallecta/kyc` in production), `KYC_STORAGE_KEY` (32 bytes, base64) | kyc module |
| Cards | `MAPLERAD_SECRET_KEY`, `MAPLERAD_WEBHOOK_SECRET` | live and flag on |
| Crypto | `YELLOWCARD_API_KEY`, `YELLOWCARD_SECRET_KEY` | live and flag on |
| Ops | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `EXPO_ACCESS_TOKEN` | optional |
| Seed | `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_REVIEWER_EMAIL`, `SEED_REVIEWER_PASSWORD`, `SEED_REVIEWER_PIN` | seed script only |

Vendor credential names and auth schemes are **unverified** against vendor docs. The module agent
that integrates a vendor confirms them and requests changes.

## 4. Feature flags

`features.dedicatedVirtualAccounts`, `features.autoBankPayouts`, `features.virtualCards`, `features.cryptoRamp`.

`requireFeature(name)` answers `503 FEATURE_DISABLED`. On crypto routes `requireMainWeb` runs
first, so companion and mobile callers always get `403 SURFACE_RESTRICTED`.

## 5. Error codes

| Status | Codes |
|---|---|
| 400 | `VALIDATION_ERROR`, `IDEMPOTENCY_KEY_REQUIRED`, `OTP_INVALID`, `ACTIVE_BALANCE_EXISTS` |
| 401 | `UNAUTHORIZED` |
| 402 | `INSUFFICIENT_FUNDS` |
| 403 | `FORBIDDEN`, `ACCOUNT_SUSPENDED`, `EMAIL_NOT_VERIFIED`, `PIN_REQUIRED`, `INVALID_PIN`, `PIN_LOCKED`, `OTP_REQUIRED`, `KYC_TIER_REQUIRED`, `LIMIT_EXCEEDED`, `SURFACE_RESTRICTED` |
| 404 | `NOT_FOUND` |
| 409 | `CONFLICT`, `DUPLICATE_IDEMPOTENCY`, `IDEMPOTENCY_KEY_REUSED` |
| 422 | `PROVIDER_REJECTED` (vendor says no, e.g. unknown meter number) |
| 429 | `RATE_LIMITED` |
| 500 | `INTERNAL_ERROR` |
| 502 | `PROVIDER_UNAVAILABLE` (only when **no money moved**, e.g. a failed lookup) |
| 503 | `FEATURE_DISABLED` |

A paid action whose vendor result is unknown is **not an error**: answer `202` with `status: "PROCESSING"`.

## 6. Shared helpers (built by `platform-core`)

```
common/errors/AppError.ts     new AppError(code: ErrorCode, message?: string, details?: FieldError[])
common/errors/codes.ts        ERROR_CODES: Record<ErrorCode, { status: number; message: string }>
common/utils/response.ts      sendSuccess(res, { message, data?, meta?, status? })
common/utils/money.ts         moneySchema, cryptoAmountSchema (output Prisma.Decimal), toMoneyString(value, dp = 2)
common/utils/crypto.ts        encrypt(text), decrypt(payload), blindIndex(value), sha256(value), safeEqual(a, b)
common/utils/reference.ts     newReference()  ->  "WLT-YYYYMMDD-XXXXXX"
common/utils/pagination.ts    paginationSchema, pageArgs(query), pageMeta(query, total)
common/utils/phone.ts         phoneSchema  (accepts 0803.., 803.., +234803..; outputs E.164)
common/utils/jwt.ts           signAccessToken(claims), verifyAccessToken(token)
common/utils/otp.ts           issueOtp(userId, purpose), assertOtp(userId, purpose, code)
common/utils/audit.ts         writeAudit(tx, { actorId, action, entityType, entityId, reason, before?, after? })
common/utils/settings.ts      getSetting(key, schema, fallback)
common/utils/telegram.ts      alertOps(title, lines, dedupeKey?)
common/middleware/            requestId, rateLimit({ name, limit, windowSec, by: 'ip' | 'user' }), requireAuth,
                              requireMainWeb, requireFeature(name), requireRole(...roles), requireKycTier(1 | 2),
                              validate({ body?, query?, params? }), getValidated(req, schemas),
                              requirePin, idempotent(), notFound, errorHandler
queues/index.ts               QUEUES, enqueue(queue, job, data, opts?), createWorker(queue, handlers),
                              scheduleRecurring(queue, id, repeat, job), enqueueNotification(input), closeQueues()
sockets/index.ts              initSockets(httpServer), emitToUser(userId, event, payload)  (also works in the worker)
common/utils/idempotency.ts   getIdempotencyKey(req)  (the validated header, for reserveDebit / openCredit)
common/utils/pricing.ts       getFxRate(pair), getMarkup(category)  (read SystemSetting `pricing.*`). Each returns `{ value, snapshot }`: the snapshot is the exact rate, spread, markup, cap and time used, to store as `pricingSnapshot`. Decision D-25
common/utils/reserved-usernames.ts  RESERVED_USERNAMES (decision D-16)
providers/storage             StorageProvider { save(key, buffer), getAccessUrl(key), delete(key) }, local encrypted and in-memory adapters
providers/types.ts            ProviderOutcome (section 8)
providers/http.ts             createVendorClient(config), toOutcomeFromError(error)
```

- `req.auth = { userId, role, kycTier, sessionId, isReviewSandbox }`.
- A session is live while the Redis key `session:<sessionId>` exists.
- Headers: `authorization`, `x-app-surface` (`web_main`, `companion`, `mobile`), `x-transaction-pin`,
  `idempotency-key`, `x-otp-code`, `x-device-id`, `x-request-id`.

## 7. Module registry

`common/types/app-module.ts`:

```ts
export type AppModule = {
  name: string;
  routes?: { path: string; router: Router }[];       // under /api/v1
  adminRoutes?: { path: string; router: Router }[];  // under /api/v1/admin, role-guarded
  webhooks?: { provider: WebhookProvider; handle: (event: WebhookEvent) => Promise<'handled' | 'ignored'> }[];
  startWorkers?: () => Worker[];                     // called by worker.ts only
};
```

Each module's `index.ts` exports `<name>Module: AppModule` next to its public functions.
`modules/index.ts` lists all of them from day one, so module agents never edit shared files.

## 8. Money API (`modules/wallet`)

`platform-core` ships these signatures as stubs that throw. The `wallet` agent implements them.
Everyone else codes against them.

```ts
type ProviderOutcome =
  | { status: 'success'; providerRef?: string; costNgn?: Prisma.Decimal; data?: Record<string, unknown> }
  | { status: 'failed'; reason: string; providerRef?: string }
  | { status: 'pending'; providerRef?: string };

type NewTransaction = {
  userId: string;
  category: TransactionCategory;
  amount: Prisma.Decimal;        // principal, fee excluded
  fee?: Prisma.Decimal;          // debit: wallet pays amount + fee. credit: wallet gets amount - fee
  profitSpread?: Prisma.Decimal; // net margin; may be set again at settlement when the real cost is known
  cost?: Prisma.Decimal;         // what Wallecta pays the provider or gateway for this transaction (0 if none)
  pricingSnapshot?: Prisma.InputJsonObject; // the rate, markup and fee rule applied, copied at creation (section 6, pricing)
  providerName?: string;
  reference?: string;            // generated when omitted; the same reference returns the same row
  idempotencyKey?: string;       // the client's key. Required on client-started money routes; the same (userId, key) returns the same row
  metadata?: Prisma.InputJsonObject;
};

createWallet(userId: string, tx: Tx): Promise<void>;
getBalances(userId): Promise<{ available; restricted; bonus; locked }>;   // Prisma.Decimal
reserveDebit(input: NewTransaction & { useBonus?: boolean }, tx?: Tx): Promise<Transaction>;
openCredit(input: NewTransaction, tx?: Tx): Promise<Transaction>;
beginProviderCall(transactionId: string): Promise<boolean>;   // PENDING -> PROCESSING; true only for the caller that won it
settleTransaction(transactionId: string, outcome: ProviderOutcome): Promise<Transaction>;
creditNow(input: NewTransaction & { bucket: 'AVAILABLE' | 'RESTRICTED' | 'BONUS' }, tx?: Tx): Promise<Transaction>;
debitNow(input: NewTransaction, tx?: Tx): Promise<Transaction>;
refundTransaction(transactionId: string, args: { reason: string; actorId?: string }): Promise<Transaction>;
transferP2P(args: { fromUserId; toUserId; amount; note? }): Promise<{ debit: Transaction; credit: Transaction }>;
requestBankPayout(args: { userId; amount; bank: { bankCode; accountNumber; accountName }; source: 'USER' | 'GIFTCARD' | 'CRYPTO'; reference?; idempotencyKey? }): Promise<Transaction>;
// One payout pipeline for every bank payout: fee, auto or manual queue (FEATURE_AUTO_BANK_PAYOUTS and the limit), Paystack transfer, reversal handling.
// The user withdrawal route calls it after PIN and OTP checks; gift card and crypto sells call it for a BANK payout.
getTransaction(userId, transactionId): Promise<Transaction>;
listTransactions(userId, filters): Promise<{ items: Transaction[]; total: number }>;
registerStatusResolver(category, resolve: (t: Transaction) => Promise<ProviderOutcome>): void;
```

The wallet module alone decides:

- which buckets a category may spend, and in what order (`BONUS` only with `useBonus`, then `RESTRICTED`, then `AVAILABLE`);
- daily and KYC tier limits (checked under the wallet lock);
- referral bonuses (on a successful, margin-earning bills, eSIM, gift card or flight transaction).

A service module therefore only: validates, calls `reserveDebit` or `openCredit`, calls its
provider, calls `settleTransaction`, and registers a status resolver for re-queries.

## 9. Other public functions

| Module | Functions |
|---|---|
| `users` | `findUserByHandle(tagOrEmail)`, `getUserContact(userId)`, `setKycTier(userId, tier, tx)` |
| `notifications` | `registerPushToken(userId, token, platform)`, `deactivatePushToken(token)` |
| `receipts` | `getReceipt(userId, reference)`, `renderReceiptPdf(userId, reference): Promise<Buffer>` |
| `support` | `createTicket(userId, { type, message, transactionId?, flightBookingId? })` |

Sending a notification is not a module call: use `enqueueNotification` from `queues`.

## 10. Queues, jobs, events

| Queue | Jobs | Processor |
|---|---|---|
| `webhooks` | `process { webhookEventId }` | `webhooks` module |
| `settlement` | `requery { transactionId }`, `sweep` (every 2 min) | `wallet` |
| `notifications` | `send { userId, type, title, body, data?, channels? }` | `notifications` |
| `maintenance` | `reset-review-sandbox { userId }` (`users`), `cleanup` (daily) | by job name |

Module agents may add queues named after their module (`flights`, `crypto`).

Socket events, sent to room `user:<id>` after authenticating the handshake with the access token:
`wallet:updated`, `transaction:updated`, `notification:new`, `card:otp`.

## 11. HTTP surface (starting point)

The module owner finalises request and response shapes and documents them in its handoff.

| Module | Routes under `/api/v1` |
|---|---|
| auth | `POST /auth/{register,verify-email,resend-otp,login,refresh,logout,forgot-password,reset-password}`, `POST/PATCH /auth/pin` |
| users | `GET/PATCH /users/me`, `GET /users/lookup?query=` (role `USER` only), CRUD `/users/beneficiaries`, `POST /users/push-token`, `DELETE /account`, `POST /account/deletion-request` and `POST /account/deletion-confirm` (public, email link) |
| config | `GET /config` (public: the four feature flags and public limits; served by `admin`) |
| kyc | `GET /kyc`, `POST /kyc/{tier1,tier2}` |
| wallet | `GET /wallet`, `GET /wallet/transactions[/:id]`, `POST /wallet/{fund,virtual-account,resolve-account,withdraw,p2p}`, `GET /wallet/banks` |
| bills | `GET /bills/catalog`, `POST /bills/{verify,pay}` |
| giftcards | `GET /giftcards/rates` (public), `GET /giftcards/catalog`, `POST /giftcards/{buy,sell}`, `GET /giftcards/orders/:id` |
| esims | `GET /esims/{destinations,plans}`, `POST /esims/purchase`, `GET /esims/orders/:id`, `POST /esims/orders/:id/topup` |
| flights | `POST /flights/{search,revalidate,book}`, `POST /flights/:id/modification-request` |
| cards | `POST /cards`, `POST /cards/:id/fund`, `PATCH /cards/:id/freeze`, `GET /cards/:id/{transactions,sensitive}` |
| crypto | `GET /crypto/rates`, `POST /crypto/buy`, `POST /crypto/sell/{quote,confirm}` |
| receipts | `GET /receipts/:reference` |
| notifications | `GET /notifications`, `POST /notifications/:id/read` |
| other | `GET /health` (no auth, outside `/api/v1`), `POST /api/webhooks/<provider>` |

Providers: `paystack`, `vtung`, `fleexa`, `tiqwa`, `maplerad`, `yellowcard`.

## 12. Data model

`id`, `createdAt`, `updatedAt` are implied on every model (`LedgerEntry` and `AuditLog` have no
`updatedAt`). `?` = optional. `$` = `Decimal(18,2)`. `*enc` fields hold AES-GCM ciphertext.

Exact enum names, in the order they first appear below: `Role`, `BeneficiaryCategory`, `PushPlatform`,
`KycIdType`, `KycProvider`, `KycStatus`, `TransactionDirection`, `TransactionCategory`,
`TransactionStatus`, `LedgerDirection`, `LedgerBucket`, `LedgerCategory`, `HoldStatus`, `BillType`,
`CardCountry`, `GiftCardType`, `GiftCardDirection`, `PayoutDestination`, `OrderStatus` (gift card, eSIM
and flight orders), `FlightTripType`, `VirtualCardBrand`, `Currency`, `VirtualCardStatus`,
`CryptoSide`, `CryptoAsset`, `CryptoNetwork`, `CryptoTradeStatus`, `SupportTicketType`,
`SupportTicketStatus`, `IdempotencyStatus`, `WebhookProvider`, `WebhookStatus`.

```
users.prisma           owner: users
  User                 email U(lowercase), username U(lowercase 3-20), phone U(E.164), firstName, lastName,
                       dateOfBirth?, passwordHash, pinHash?, pinFailedAttempts=0, pinLockedUntil?,
                       role[USER SUPER_ADMIN FINANCE_OPS KYC_SUPPORT]=USER, kycTier=0, referralCode U,
                       referredById? (User), emailVerifiedAt?, isReviewSandbox=false, isSuspended=false, deletedAt?
  SavedBeneficiary     userId, category[AIRTIME DATA ELECTRICITY CABLE BETTING BANK WALLECTA_TAG], label,
                       identifier, providerCode="", metadata? ; U(userId, category, identifier, providerCode)

notifications.prisma   owner: notifications
  PushToken            userId, token U, platform[IOS ANDROID WEB], isActive=true, lastSeenAt
  Notification         userId, type, title, body, data?, readAt?

kyc.prisma             owner: kyc
  KycVerification      userId, tier, idType[NIN BVN PASSPORT DRIVERS_LICENSE], idNumber*enc, idNumberHash,
                       selfieUrl?, documentUrl?, provider[PREMBLY DOJAH], providerRef?,
                       status[PENDING VERIFIED REJECTED], rejectionReason?, reviewedById?, reviewedAt?
                       SQL: unique (idType, idNumberHash) where status = 'VERIFIED'
  (SQL also: email and username equal their lowercase; ledger amount > 0; append-only trigger on ledger_entries)

wallet.prisma          owner: wallet
  Wallet               userId U, currency="NGN", availableBalance$=0, restrictedBalance$=0, bonusBalance$=0,
                       lockedBalance$=0, version=0 ; SQL: CHECK each balance >= 0
  Transaction          userId, reference U, idempotencyKey?, direction[CREDIT DEBIT],
                       category[DEPOSIT WITHDRAWAL P2P BILLS GIFTCARD ESIM FLIGHT CARD CRYPTO REFERRAL ADJUSTMENT],
                       status[PENDING PENDING_MANUAL_PAYOUT PROCESSING SUCCESS FAILED REFUNDED],
                       amountNgn$, feeNgn$=0, costNgn$=0, profitSpreadNgn$=0, pricingSnapshot?, providerName?, providerRef?, counterpartyUserId?,
                       receiptUrl?, failureReason?, needsReview=false, reviewReason?, requeryCount=0,
                       nextRequeryAt?, settledAt?, metadata?
                       U(userId, idempotencyKey); index (userId, createdAt), (status, nextRequeryAt), (providerRef)
  LedgerEntry          walletId, transactionId?, direction[CREDIT DEBIT], bucket[AVAILABLE RESTRICTED BONUS LOCKED],
                       amount$, balanceBefore$, balanceAfter$,
                       category[DEPOSIT WITHDRAWAL P2P HOLD CAPTURE RELEASE REFUND PAYOUT FEE REFERRAL_BONUS ADJUSTMENT],
                       idempotencyKey U, description, metadata?
  WalletHold           transactionId U, walletId, amount$, fromAvailable$, fromRestricted$, fromBonus$,
                       status[HELD CAPTURED RELEASED], capturedAt?, releasedAt?
  Withdrawal           transactionId U, userId, bankCode, bankName, accountNumber, accountName,
                       recipientCode?, approvedById?, approvedAt?, rejectedReason?
  VirtualBankAccount   userId, bankName, accountNumber U, accountName, providerRef, isActive=true

bills.prisma           owner: bills
  BillOrder            userId, transactionId U, billType[AIRTIME DATA ELECTRICITY CABLE BETTING EXAM_PIN INTL_AIRTIME],
                       serviceCode, recipient, customerName?, planCode?, token*enc?, providerOrderRef?

giftcards.prisma       owner: giftcards
  GiftCardRate         brand, country[US UK CA EU], cardType[ECODE PHYSICAL], minUsd$, maxUsd$,
                       wholesaleRateNgn$, userRateNgn$, isActive=true ; U(brand, country, cardType)
  GiftCardOrder        userId, transactionId U, direction[BUY SELL], brand, country, cardType, amountUsd$,
                       appliedRateNgn$, payoutNgn$?, payoutDestination[WALLET BANK]?, bankDetails?,
                       code*enc?, pin*enc?, codeHash?, imageUrls[], status[PENDING PROCESSING SUCCESS FAILED], providerOrderRef?
                       SQL: unique (codeHash) where direction = 'SELL' and status <> 'FAILED'

esims.prisma           owner: esims
  EsimOrder            userId, transactionId U, countryCode, planName, dataVolumeMb, validityDays, priceNgn$,
                       iccid?, lpaString?, smdpAddress?, activationCode?, qrCodeUrl?, status[like GiftCardOrder]

flights.prisma         owner: flights
  FlightBooking        userId, transactionId U, tripType[ONE_WAY ROUND_TRIP], originIata, destinationIata,
                       departureDate, returnDate?, airlineName, pnrCode?, eTicketNumber?, passengers*enc,
                       baseFareNgn$, markupNgn$, totalNgn$, status[like GiftCardOrder], ticketPdfUrl?

cards.prisma           owner: cards
  VirtualCard          userId, providerCardId U, brand[MASTERCARD VISA], currency[USD NGN], maskedPan,
                       expiryMonth, expiryYear, balanceUsd$=0, status[ACTIVE FROZEN TERMINATED], consecutiveDeclines=0

crypto.prisma          owner: crypto
  CryptoTrade          userId, transactionId? U, side[BUY SELL], asset[USDT USDC BTC SOL],
                       network[TRC20 BEP20 SOL POLYGON BTC], cryptoAmount(24,8), rateNgnPerUsd$, fiatAmountNgn$,
                       spreadNgn$, pricingSnapshot?, destinationWalletAddress?, depositAddress?, txHash?, quoteExpiresAt?,
                       status[QUOTED PENDING PROCESSING SUCCESS FAILED EXPIRED]

support.prisma         owner: support
  SupportTicket        userId, type[FLIGHT_MODIFICATION REFUND OTHER], transactionId?, flightBookingId?,
                       status[OPEN IN_PROGRESS RESOLVED REJECTED], message, resolution?, handledById?

platform.prisma        shared infrastructure
  IdempotencyKey       userId, key, route, requestHash, status[IN_PROGRESS COMPLETED], responseStatus?,
                       responseBody*enc?, expiresAt ; U(userId, key)
  WebhookEvent         provider[PAYSTACK VTUNG FLEEXA TIQWA MAPLERAD YELLOWCARD], eventId, eventType, payload,
                       status[RECEIVED PROCESSED IGNORED FAILED], attempts=0, lastError?, processedAt? ; U(provider, eventId)
  AuditLog             actorId, action, entityType, entityId, reason?, before?, after?, ip?
  SystemSetting        key (id), value Json, updatedById?
```

Table-access exceptions to "owner only":

- `auth` reads and writes `User` credential and verification columns, and creates the user.
- `common/middleware` reads `User` and updates the PIN counters; `idempotent()` owns `IdempotencyKey`.
- `common/utils` writes `AuditLog` and reads `SystemSetting` (`admin` edits it).
- `webhooks` owns `WebhookEvent`.

## 13. Additions made by waves 0 and 1

What the code now exports or serves beyond sections 6 to 12. The exact signatures are in the area's handoff.

| Area | Addition | Where it is described |
|---|---|---|
| platform-followups | `StorageProvider.read(key)`; `getFxRate`, `getMarkup`, `applyMarkup` (return `{ value, snapshot }`; settings `pricing.fx.<PAIR>`, `pricing.markups.<category>`); setting `bills.minAirtimeNgn`; `GET /api/v1/config` (`{ features, limits: { tier0DailyNgn, minAirtimeNgn } }`, cached 60 s, weak ETag) | `docs/handoff/platform-followups.md` |
| wallet | `getTransactionByReference`, `getWithdrawalFee`, `notifyWalletChange`, `BankPayoutRequest.bank.bankName?`, `transferP2P({ idempotencyKey?, reference? })`, `reserveDebit({ useBonus })`, `ledgerCheck()`, `revenueCheck()`; admin routes under `/api/v1/admin/wallet`; webhook `POST /api/webhooks/paystack` | `docs/handoff/wallet.md` |
| identity | `UserContact.isReviewSandbox`; `resetReviewSandbox`; routes `POST /auth/pin/otp`, `POST /auth/refresh` (cookie on web, body on mobile), `POST /auth/logout`, `DELETE /users/push-token`; header `x-device-id` is required on login for real users; Redis keys for sessions, refresh tokens, devices and OTP cooldowns | `docs/handoff/identity.md` |
| comms | `registerReceiptSource(category, fn)`, `NOTIFICATION_TYPES`, the `Receipt` shape, `GET /receipts/:reference` and `GET /receipts/:reference/pdf`, support routes (user `GET /support/tickets`; staff `GET /api/v1/admin/support/tickets`), the `notification:new` payload; the `in_app` channel means a row plus the socket event | `docs/handoff/comms.md` |

Transaction PIN is **4 digits** (decision D-27). One-time email codes are 6 digits.
