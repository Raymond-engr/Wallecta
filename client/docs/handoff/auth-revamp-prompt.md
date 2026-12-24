# Handover Revamp Prompt: Login & Signup

You are continuing the mobile-first UI revamp in Wallecta (`client/`, branch `dashboard-ui-revamp`). The `/login` and `/signup` screens already exist and are visually close to the Figma frames. Do not redesign them. The job is correctness, mobile polish, accessibility, and the RTK Query migration. The Terms & Privacy checkbox was moved from login to signup; keep it on signup only.

## Read before writing code

1. `client/AGENTS.md`, `client/CONVENTIONS.md`, `RTK_QUERY_INTEGRATION_GUIDE.md`
2. `FRONTEND_FIGMA_RECONCILIATION.md`: the Auth row in section 2, section 4 (data layer, forms, theme), section 5 questions 1, 2, 7 and 8, and section 6
3. `docs/handoff/dashboard-airtime-revamp.md` sections 4 and 11
4. `docs/handoff/referrals.md` only for the established copy and verification tone
5. Current implementation:
   - `src/app/(auth)/login/page.tsx`, `src/app/(auth)/signup/page.tsx`
   - `src/components/auth/*` (shell, header, forms, social buttons, art, divider)
   - `src/lib/validations/auth.ts`
   - `src/services/auth.ts`, `src/services/api.ts`
   - `src/store/api/authApi.ts`, `src/types/api/auth.ts`, `src/store/slices/authSlice.ts`, `src/providers/store-provider.tsx`
   - `src/app/globals.css`, `src/lib/styles.ts`, `src/components/ui/{input,password-input,checkbox,label,field-error,button}.tsx`
6. `node_modules/next/dist/docs/` for any routing, metadata or redirect change.

## Scope

### 1. Terms & Privacy checkbox

- The checkbox lives on **signup only** and is required. Login has no checkbox.
- On signup it sits above the primary button, uses the shared `Checkbox`, `Label`, `FieldError` and `underlineLink` components, and links to `/terms`.
- Keep the "Terms & Privacy" copy and the `Accept the Terms & Privacy to continue` error.
- The acceptance flag is **UI-only**. Do not send `terms` to the backend.
- Keep the first-invalid focus behavior. The checkbox must be keyboard-operable and its error announced through `aria-describedby`.

### 2. Migrate auth off axios

- Replace `src/services/auth.ts` calls with `useLoginMutation` and `useRegisterMutation` from `src/store/api/authApi.ts`.
- Use `normaliseApiError` from `src/lib/api-error.ts` for user-facing messages, not the axios `getErrorMessage`.
- `useLoginMutation` already stores the access token and dispatches `signedIn`. Keep that behavior, show the success toast, and redirect to `/dashboard` with `useRouter`.
- Registration should either log the user in if the contract returns a session, or send them to `/login` with a success toast. Do not invent an OTP step.
- Keep the Zod schemas. Do not add React Hook Form while question 7 is unresolved.
- Delete `src/services/auth.ts` and `src/services/api.ts` once nothing imports them. Do not duplicate endpoints in a second API client.

### 3. Login fields (completed)

- Login is email and password only. The Name field, its state, schema property, error slot and focus-order entry are already removed. Do not add it back.
- The Google and Apple buttons stay side by side at every width. Mobile uses the short `Google` / `Apple` labels; `sm+` uses `Login with Google` / `Login with Apple`. Preserve both.
- Keep the `/forgot-password` link. The route itself is out of scope.

### 4. Align signup with the backend contract

The backend registration contract is `RegisterArgs` in `src/types/api/auth.ts`:

`firstName`, `lastName`, `username`, `email`, `phone`, `password`, optional `referralCode`.

The current signup form collects a single name, email, password and confirmation. This is the blocking gap in reconciliation question 1.

- Do not invent new visible fields without Raymond/design confirmation.
- If the field set is confirmed, add first name, last name, username (`@tag`, 3–20 lowercase letters/digits), phone (`+234`) and optional referral code using the existing `Input`, `Label` and `FieldError` patterns. Keep the form compact and mobile-first.
- Update `signupSchema` so it mirrors `RegisterArgs` one-to-one, and keep `confirmPassword` and `terms` as client-only checks.
- If confirmation is not available, leave the form as-is, do not ship a payload the backend rejects, and document the blocker in the handoff.

### 5. Preserve the visual design and mobile behavior

- Keep `AuthShell`, the 686px brand panel, the plan-pattern background, `rounded-panel`, the artwork and the copyright line. The art is hidden below `lg`.
- Keep Sora on auth pages. DM Sans is the `(app)` font only.
- Auth has no dark frames. Do not invent a dark auth theme; keep it light and use the existing tokens.
- Works at 360px: no horizontal scroll, no clipped error text, 44px-ish touch targets, checkbox label tappable, footer respects the bottom of the viewport.
- Login shows two labelled social buttons; signup keeps four icon-only buttons. Do not wire OAuth until `/server` exposes it; keep the informational toast.
- Use `PasswordInput` on both password fields for the visibility toggle. Do not add an extra "show password" affordance that differs between screens.
- No em dashes in customer-facing copy.

### 6. States and accessibility

- Loading: disable the submit button, set `aria-busy`, keep entered values, never double-submit.
- Errors: field-level messages via `FieldError`, `aria-invalid`, `aria-describedby`, focus the first invalid field, and toast only for submission failures.
- Success: one toast. Do not leave the user on a blank form after a successful login.
- Every input has a real label. Social icon-only buttons keep `aria-label`. The artwork panel stays `aria-hidden`.
- Respect `prefers-reduced-motion` for any added motion.

### 7. Documentation

- Create `docs/handoff/auth.md` with: current behavior, the terms placement, the API migration, the signup field decision, states, and remaining routes.
- Update `docs/handoff/dashboard-airtime-revamp.md` section 11 with what changed.
- Update the Auth row in `FRONTEND_FIGMA_RECONCILIATION.md` so it no longer says the forms use axios once the migration is complete. Note the terms placement.
- If a stub or contract guess remains, record it in `FRONTEND_PROGRESS.md`.

## Guardrails

- Do not redesign the screens or add new sections. This is a correctness and polish pass.
- Do not add a dependency. Keep plain React state plus Zod until the form-library question is answered.
- Do not add comments to code. Keep the existing comment style only where it explains a non-obvious Figma measurement.
- Do not commit, amend, push or open a PR unless asked.
- Do not touch `src/components/dashboard/wallet-overview.tsx`; it has an unrelated uncommitted change.
- Keep the Terms & Privacy checkbox on signup only. Removing it from login is intentional.

## Out of scope

- Email OTP, forgot password, reset password, set transaction PIN, and social OAuth screens.
- Redesigning the auth shell or artwork.
- Dark auth frames.
- Backend contract changes.

## Verification

Run and report all of these:

```bash
npm run typecheck
npm run lint
npm run build
npx --yes impeccable detect http://localhost:3000/login
npx --yes impeccable detect http://localhost:3000/signup
```

Then check both routes at 360, 390, 768 and 1280 in the browser: no overflow, no hidden button, the terms block only on signup, and the error state visible when signup is submitted unchecked.

`impeccable detect` currently returns 0 anti-patterns but flags the shared input placeholders at 1.6:1 contrast. If you raise that contrast, change it in the shared `Input`, not per screen.
