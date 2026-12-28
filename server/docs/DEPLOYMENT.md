# Deployment, go-live gate and reminders

Production target: a Linux VPS (Ubuntu) with Nginx, PM2, PostgreSQL and Redis. Nothing here is built
by the code agents; it is the owner's checklist. Tick items off when done.

## 1. Reminders: do not forget

- [ ] **WebSockets on the VPS.** Nginx drops WebSockets unless the server block has the upgrade
      headers (section 3). Without it, live balance and order updates fail silently.
- [ ] **KYC files on the VPS disk** need the four rules in section 5, above all the **off-server daily backup**.
- [ ] **Redis must use `noeviction`.** The default can silently delete queued payment jobs.
- [ ] **Sandbox gate** (section 6) before any production vendor key is set.
- [ ] **Legal launch gate** L-01 in `DECISIONS.md` (customer balances) and L-04 for crypto.
- [ ] **Back up `KYC_STORAGE_KEY` together with `ENCRYPTION_KEY`.** Without it the stored KYC files cannot be read.
- [ ] **Set the pricing settings before launch** (`pricing.fx.*`, `pricing.markups.*`) in the admin. The seed does not create them in
      production, so purchases that need a rate are refused until they exist.
- [ ] **Paystack dashboard:** webhook URL `POST /api/webhooks/paystack`, transfer confirmation (OTP) turned off, Transfers and
      dedicated accounts allowed for the account. Set `PAYSTACK_WEBHOOK_SECRET` when the verifier supports it (see the wallet handoff).
- [ ] Rotate the seeded admin password and the reviewer PIN; set real `SEED_*` values only on first seed.
- [ ] Set `PROVIDERS_MODE=live` only on the production server. The app refuses `fake` in production.

## 2. Server setup

- [ ] Node 24 (nvm or NodeSource), PM2, Nginx, Certbot, PostgreSQL 17, Redis 7.
- [ ] Firewall: allow 22, 80, 443 only. PostgreSQL and Redis listen on localhost only.
- [ ] Redis: `maxmemory-policy noeviction`, `appendonly yes`.
- [ ] Create a database and a user with a strong password. `DATABASE_URL` in a `.env` readable only by the app user (`chmod 600`).
- [ ] `npm ci`, `npx prisma migrate deploy` (never `migrate dev` in production), `npm run build`.
- [ ] Seed once: `npm run db:seed` with real `SEED_*` values.
- [ ] PM2: the API (`dist/server.js`, cluster mode is allowed because sockets use the Redis adapter) and
      **one** worker (`dist/worker.js`, a single fork process). `pm2 save`, `pm2 startup`.
- [ ] The app already sets `trust proxy` (one proxy hop), so rate limits see the real client IP behind Nginx.
- [ ] Log rotation for PM2 logs.

## 3. Nginx for `api.wallecta.com`

Certbot manages the certificate lines. The second `location` block is the one people forget.

```nginx
server {
  listen 443 ssl http2;
  server_name api.wallecta.com;
  # ssl_certificate and ssl_certificate_key are added by Certbot

  location / {
    proxy_pass http://127.0.0.1:5000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-Host $host;
  }

  location /socket.io/ {
    proxy_pass http://127.0.0.1:5000/socket.io/;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_read_timeout 86400s;
    proxy_send_timeout 86400s;
  }
}
```

Webhooks need the raw body, so do not add body rewriting or large buffering rules to `location /`.

## 4. Backups

- [ ] Daily `pg_dump` of the database, kept 14 days, **copied off the server** (rclone to another provider).
- [ ] Test a restore once, on a spare machine, before launch.
- [ ] Back up `.env` separately and securely. Losing `ENCRYPTION_KEY` makes every encrypted value
      (gift card codes, ID numbers, KYC files) unreadable forever.

## 5. KYC files on the VPS (decision D-14)

Allowed at launch if all four rules hold:

1. **Outside any public web root.** Store under `/var/lib/wallecta/kyc/`, never in a folder Nginx or
   Next.js serves. Admins reach files only through an authenticated backend endpoint that checks the
   role and writes an audit row for every view.
2. **Encrypted before writing.** AES-256-GCM with a key from the environment; store `.enc` files and
   decrypt in memory when streaming to an authorised admin.
3. **Backed up off the VPS daily** (encrypted, for example rclone to another provider). Losing KYC
   records can break NDPA 2023 retention rules and partner audits.
4. **Behind a `StorageProvider`** (`save`, `getAccessUrl`, `delete`) so Cloudflare R2 or S3 can
   replace the local adapter by changing one file.

Also keep the full vendor verification JSON and the vendor reference in Postgres, so there is an
audit trail even if the vendor deletes its session. Set a retention period with the client's lawyer.

## 6. Sandbox gate (before production keys)

For each vendor, run the flows below in its sandbox, with the real adapter, and record the result in
the module's handoff. Only then set production keys.

- [ ] Paystack: checkout funding and webhook, dedicated account (if enabled), bank resolve, transfer, transfer reversal.
- [ ] VTU.ng: airtime, data, electricity token, cable, betting, exam pin, gift card buy and sell. Note that
      its sandbox does not keep transactions, so status look-ups return 404 there; test the re-query
      logic with the fake adapter as well.
- [ ] Reloadly, Fleexa (order, QR, top-up), Tiqwa (search, revalidate, book, ticket), Maplerad (create,
      fund, freeze, 3DS webhook), Yellow Card (buy, sell quote, confirm), Prembly or Dojah (NIN, BVN, liveness).
- [ ] Each vendor webhook: bad signature rejected, duplicate ignored, failed three times raises a Telegram alert.
- [ ] A vendor timeout leaves the order `PROCESSING` and the sweeper resolves it, never an automatic refund.
- [ ] Reconciliation: the ledger invariant (credits minus debits equals each balance) holds after the whole run.

## 7. Go-live

- [ ] L-01 to L-05 in `DECISIONS.md` are closed or consciously accepted.
- [ ] Reviewer demo account works and resets after deletion.
- [ ] Telegram bot token and chat id set; send a test alert.
- [ ] Rate limits and Helmet verified behind Nginx. CORS lists only the real origins.
