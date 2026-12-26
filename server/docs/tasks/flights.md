# Task: flights (wave 3, product phase 2)

Area `flights`. Owns `src/modules/flights/**`, `prisma/schema/flights.prisma`, `src/providers/flights/`.
Depends on `wallet` and `comms` (`createTicket`, `renderReceiptPdf`).

## Step 0 (Tiqwa)

Verify from Tiqwa's current docs: auth, search, price confirmation, booking, ticketing (synchronous
or not), status look-up, webhooks, cancellation. **Confirm whether international routes are really
supported** (the PRD says yes; the owner decided domestic only if not). If not, ship domestic only
and say so. Confirm airline coverage (Air Peace, Ibom Air, United Nigeria) and fare expiry rules.

## Build

- `POST /flights/search` (one way and round trip, adults, children, infants, cabin; Nigerian hubs
  first), `GET /flights/airports?query=` from a bundled airport list, `POST /flights/revalidate`
  (live fare, returns a fare lock with an expiry), `POST /flights/book`, `POST /flights/:id/modification-request`.
- Book needs Tier 1, PIN and an idempotency key. Revalidate right before charging; if the price moved
  or the lock expired, answer with the new fare and do not charge. Collect title, names, date of
  birth, gender, phone, email, and passport (number, country, expiry) for international. Store
  `passengers` encrypted.
- Markup from settings (decision): flat NGN 4,000 per passenger domestic; 3% capped at NGN 25,000
  international; both editable. The user pays base fare plus markup; `profitSpreadNgn` is the markup.
- Standard money flow; ticketing that is not instant stays `PROCESSING` and is polled by a job on
  queue `flights`. Save PNR and e-ticket number, and generate the PDF with `renderReceiptPdf`.
- Cancellations and date changes only create a support ticket (`createTicket`); there is no automatic refund.
- Status resolver for `FLIGHT`, webhook handler if Tiqwa has one, alert Telegram when Tiqwa's balance is low.

## Done when

Search to ticket works against the fake adapter for all three outcomes; stale fare, expired lock and
fare increase tested; handoff has the shapes.

## Integration facts (wave 0 and 1 are merged)

- Read "Rules for modules that sell things" in `docs/handoff/wallet.md`; register `registerStatusResolver('FLIGHT', ...)` and
  `registerReceiptSource('FLIGHT', ...)` (ticket numbers only for the owner).
- **Export an ownership check** (for example `assertOwnsFlightBooking(userId, bookingId)`) and tell comms: support currently reads
  `FlightBooking` directly (`support.service.ts`, `assertOwnsFlightBooking`) and must switch to your function.
- The modification request route calls `createTicket`; the staff queue is `GET /api/v1/admin/support/tickets`.
