# Task: kyc (wave 2)

Area `kyc`. Owns `src/modules/kyc/**`, `prisma/schema/kyc.prisma`, `src/providers/kyc/`. Depends on
`identity` (`setKycTier`) and the storage provider from `platform-followups`.

## Step 0

Pick the vendor named by `KYC_PROVIDER` (Prembly or Dojah). Verify from current docs: NIN and BVN
lookup, name and date-of-birth matching, selfie liveness, document verification, auth, webhooks,
sandbox, price per call, and whether the vendor keeps the files. Write it in the handoff.

## Build

- `GET /kyc` status and limits for the user. `POST /kyc/tier1` (NIN or BVN): look up, match first
  name, last name and date of birth, store `idNumber` encrypted plus `idNumberHash` (blind index), keep
  the full vendor result JSON and reference, then `setKycTier(userId, 1)`. A hash already `VERIFIED`
  on another account is rejected with a neutral message and flagged for review.
- `POST /kyc/tier2` (multipart: government ID image, selfie): upload through the `StorageProvider`
  (encrypted, never a public path), call the vendor, set tier 2 on a clear pass, otherwise `PENDING`
  into a manual queue for `KYC_SUPPORT`.
- Rules: 3 attempts per day, never log ID numbers or files, accept only image types under a size
  limit, check magic bytes not just extensions.
- Admin routes: queue, view a file (role check, audit row for every view, streamed after decrypt),
  approve or reject with a reason. Reviewed items notify the user.
- Webhook handler if the vendor reports results asynchronously.

## Done when

Tests cover match, mismatch, duplicate ID, manual review path, and that files are encrypted at rest.

## Integration facts (wave 0 and 1 are merged)

- Files: `getStorageProvider()` from `src/providers/storage` (it has `save`, `read`, `getAccessUrl`, `delete`). Back up `KYC_STORAGE_KEY` with `ENCRYPTION_KEY`.
- Export a function that deletes or anonymises a user's KYC rows and files; `users` calls it when an account is deleted
  (see `integration-cleanup`). Keep the vendor result JSON only as long as the retention rule allows.
- The wallet's dedicated-account adapter may need a BVN that only this module holds (`docs/handoff/wallet.md`, open question 4). Export
  a function that returns a verified BVN reference for a user if the owner decides to supply it.
- A withdrawal to a name that does not match the KYC name is an open owner decision; keep a function ready that returns the verified name.
