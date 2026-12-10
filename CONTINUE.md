# CONTINUE.md: handoff for the next session / model

Read this fully before touching code. It is the source of truth for how this project is built.
Code structure and style rules are in [`client/CONVENTIONS.md`](client/CONVENTIONS.md); where the two differ, that file wins.
Per-page status of the app pages is in `docs/handoff/`.

## 1. What this project is

**Wallecta**: a fintech app (gift cards, crypto, wallet). Frontend is built **page by page from Figma frames**.

- Figma file: `https://www.figma.com/design/XU5gND1ZNmAXnyBAGucPpp/Wallecta` (fileKey `XU5gND1ZNmAXnyBAGucPpp`)
- Monorepo: `client/` (all frontend), `server/` (empty, `.gitkeep` only; not started)
- The owner pastes one Figma `?node-id=...` link per page. Build exactly that frame.

## 2. Stack (versions chosen deliberately)

| Piece | Version | Note |
|---|---|---|
| Next.js | 16.5.x (App Router, Turbopack) | `next dev` / `next build` use Turbopack by default |
| React | 19.3.x | |
| Tailwind CSS | 4.3.x | CSS-first config: tokens live in `src/app/globals.css` (`@theme inline`). No `tailwind.config.js`. |
| TypeScript | **~6.0.3, do not bump to 7** | `eslint-config-next@16.5` and `typescript-eslint` require `typescript <6.1`. |
| ESLint | **^9.39, do not bump to 10** | `eslint-plugin-react`, `jsx-a11y`, `import` do not support ESLint 10 yet. npm prints a "9.x no longer supported" warning; ignore it for now. |
| UI | shadcn/ui "new-york" style, hand-written in `src/components/ui` | Radix primitives + `class-variance-authority` + `cn()` |
| Forms/validation | plain React state + **zod 4** (`z.email()`, `z.flattenError()`) | No react-hook-form (matches the owner's other repos) |
| HTTP | axios (`src/services/api.ts`) | base URL from `NEXT_PUBLIC_API_URL` |
| Toasts | sonner (`<Toaster />` in root layout) | |
| Icons | lucide-react | |
| Font | **Sora** via `next/font/google` (`--font-sora`), weights 200/400/600/700/800 (800 is only the mobile hero H1) | |

Revisit the two pinned versions when Next ships TS 7 / ESLint 10 support.

## 3. Conventions (copied from the owner's other repos: `ibr-tetfund-client`, `ubjh-client`)

- `src/` layout, path alias `@/*` -> `./src/*`.
- `src/app` routes with **route groups** (e.g. `(auth)`) for shared layouts; `src/components/ui` for shadcn-style primitives; feature components in `src/components/<feature>/`; `src/lib` utils (`cn`); `src/services` API layer; `src/contexts` / `src/hooks` (empty so far).
- Pages are thin Server Components: export `metadata`, render a feature component. Only add `"use client"` where state/handlers are needed.
- Feature component files are kebab-case (`login-form.tsx`); ui primitives are lowercase (`button.tsx`).
- shadcn alias config is in `client/components.json` (`npx shadcn@latest add <component>` works).
- **Commit message at the end of every task** (owner's standing rule from their `GEMINI.md`).

## 4. Design tokens (from Figma "Login Page")

Defined once in `client/src/app/globals.css`. **Use the utilities, never hardcode hex/px values in components.**

| Token | Value | Utility |
|---|---|---|
| Brand blue | `#2F2FE4` | `bg-brand`, `text-brand`, `border-brand` |
| Brand hover | `#2626C2`, *invented, not in Figma* | `hover:bg-brand-hover` |
| Border/divider/checkbox outline | black @ 20% | `border-line`, `bg-line` |
| Label / "or" text | black @ 60% | `text-ink-muted` |
| Placeholder | black @ 20% | `placeholder:text-ink-faint` |
| Error | `#D92D20`, *invented, not in Figma* | `text-destructive`, `border-destructive` |
| Control radius | 12px | `rounded-control` |
| Checkbox radius | 5px | `rounded-checkbox` |
| Brand panel radius | 38px | `rounded-panel` |
| Page frame radius | 48px | `rounded-page` (unused so far) |
| Control height | 56px | `h-14` |
| Type | Sora. H1 36/36 SemiBold; body 16/16 Regular; button text 16/16 SemiBold; footer 13/13 ExtraLight | `font-semibold`, `font-normal`, `font-extralight` |

When a new frame introduces new colors/sizes, add them as tokens in `globals.css` first, then use them.

## 5. Workflow for building each Figma page

The owner's prompt (keep following it):

> Build this Figma frame as a responsive Next.js App Router page using TypeScript and Tailwind CSS: `[?node-id=... link]`
> - Inspect the Figma layout, spacing, typography, and color tokens first before writing code.
> - Use semantic HTML and clean reusable components.
> - Match the exact visual hierarchy, padding, and font sizes from the design.
> - Output the complete code cleanly so I can copy it directly into my `app/` directory.

Steps that worked (Figma MCP):

1. `create_session` (fileKey + short description), load the `figma-design-to-code` skill, then `get_design_context` on the node.
2. **Big frames return only sparse metadata.** Then: call `get_screenshot` for the visual target, and call `get_design_context` (with `excludeScreenshot: true`) on each child node id from the metadata, one component at a time. Use `skillNames: "resource:figma-design-to-code"`.
3. If a call is rate-limited, run `whoami` (the tool docs ask for it), then retry. If the error says the **Starter plan tool call limit** was reached, that is a usage quota: stop, tell the owner, and do not guess the missing design values. Budget calls: one `get_screenshot` + one `get_design_context` per child component adds up quickly on big frames.
4. Read-only details that `get_design_context` omits (fills/radius/rotation of a huge container) can be fetched with `use_figma` (load the `figma-use` skill first; keep it read-only).
5. **The sandbox cannot download Figma asset URLs** (host blocked). Do not use the temporary `figma.com/api/mcp/asset/...` URLs in code. Instead: reference a local path under `client/public/images/...` and give the owner a table (layer, node id, format, scale, save-as path), exactly like `client/public/images/ASSETS.md`. Add new rows to that file.
6. Decorative patterns made of hundreds of vector layers: ask for a single exported image instead of rebuilding them.
7. Verify before handing back: `cd client && npm run typecheck && npm run lint && npm run build`. (In a sandbox with no internet, `next build` fails on Google Fonts; set `NEXT_FONT_GOOGLE_MOCKED_RESPONSES` to a mock module for verification only.)

## 6. Current state

### Done
- Project scaffold (`client/`, empty `server/`), tokens, Sora font, root layout + Toaster.
- `/` is the landing page (hero, "Our services", "How Wallecta works", the figures and testimonials section, call to action and footer, light and dark). See `docs/handoff/landing-page.md`.
- **Referrals page** (`/referrals`, app Figma file `QOO2CoD2JYMiHX3jEChfoX`, node `76:1636`): `src/components/referrals/` (header, stats, link + copy button, steps, rewards). Needs `./fetch-referral-assets.sh` for two icons. Status and open questions: `docs/handoff/referrals-page.md`.
- **Transactions page** (`/transactions`, app Figma file `QOO2CoD2JYMiHX3jEChfoX`, node `76:2458`): `src/components/transactions/` (header, stat cards, filters + table + pagination sharing state in `transactions-browser`, insights panel with volume chart, breakdown donut and 2FA reminder). Needs `./fetch-transactions-assets.sh` for two SVGs. Status and open questions: `docs/handoff/transactions-page.md`.
- **Login page** (`/login`, Figma node `286:8836`):
  - `src/app/(auth)/login/page.tsx` composes `<AuthShell art={<LoginArt />}>` (two-column auth layout: form left, brand panel right on `lg+`, panel hidden below `lg`). Each auth page supplies its own `art`; there is no shared `(auth)/layout.tsx`.
  - `src/components/auth/`: `auth-shell.tsx`, `auth-showcase.tsx` (panel frame + shared pattern; exports `cq()` to position artwork in `cqw` units so it scales with the panel), `login-art.tsx`, `login-form.tsx`, `social-auth-buttons.tsx` (`mode="login" | "signup"`), plus shared `auth-header.tsx` and `or-divider.tsx`.
  - `src/components/ui/{button,input,label,checkbox,field-error,password-input}.tsx`; `src/lib/styles.ts` (`underlineLink`).
  - `src/lib/validations/auth.ts` (zod), `src/services/{api,auth}.ts`.
  - Responsive: social buttons stack under `sm`; H1 shrinks to 28px on phones.
- **Signup page** (`/signup`, Figma node `297:10060`): `signup-form.tsx`, `signup-art.tsx`, `PasswordInput` (eye toggle), `signupSchema` (name, email, password >= 8, confirm must match), `signup()` service posting to `/auth/register`. Four icon-only social buttons (Google, Apple, Facebook, X). No terms checkbox (not in the design).
  - Accessible: labels bound to inputs, `aria-invalid`/`aria-describedby` + `role="alert"` errors, first invalid field is focused, visible focus ring, decorative panel is `aria-hidden`.

### Login and signup geometry (verified)

Both pages were measured in a headless browser at 1440 x 1024 against Figma `46:1126` and `46:4084`: the form column, every field, buttons, divider, the panel (730, 24, 686 x 976) and every artwork layer are at their exact Figma positions. The footer text is 3px narrower only because the stray space before the comma was removed. Details and the few deliberate differences: `docs/handoff/login-signup-pages.md`.

### Landing page and theme (`/`, Figma hero `18:892` light / `18:956` dark; services `50:5134` light / `50:5104` dark; how it works `53:5247` light / `53:5167` dark; figures and testimonials `54:5413` light / `54:5326` dark; call to action and footer `65:333` light / `64:148` dark; mobile, whole page, dark only `65:357`)

- Components in `src/components/landing/` (`landing-shell` is only the themed page frame; `hero-stage` is the hero's 1440 canvas with the glows; then `site-nav`, `hero`, `hero-art`, `hero-features`, `services`, `service-card`, `how-it-works`, `steps-timeline`, `featured-service`, `gift-card-quote-form`, `trust-stats`, `testimonials`, `testimonial-carousel`, `testimonial-card`, `cta-banner`, `site-footer`, `footer-theme-switch`, `footer-icons`, `lines`, `glow`, `landing-glows`). Each section brings its own `@container` canvas, so a new section goes next to `HeroStage` in `page.tsx`, not inside it; page is `src/app/page.tsx`.
- Dark mode is class-based: `<html class="dark">`, set by an inline script in `<head>` (saved choice in `localStorage["wallecta-theme"]`, else the OS preference) and by `ThemeToggle`. Hook: `src/lib/theme.ts`.
- **Only the landing tokens change in dark** (`page`, `nav-surface`, `feature`, `heading`, `eyebrow`, `cta`, `nav-cta`, `outline-*`, `section`, `section-accent`, `service-*`, `footer-link`). Auth and app pages have no dark frames and stay light even when `.dark` is set. When a dark frame arrives for a page, add its dark values to `.dark` in `globals.css`.
- The navbar pill token is `nav-surface` (not `surface`, which the app pages already use).
- Glows are CSS circles (Figma layer blur 200/800 = CSS `blur(100px)` / `blur(400px)`); the phone and coins are the same files the login panel uses.
- Status, open questions and differences from Figma: `docs/handoff/landing-page.md`.

### Not done / open questions
- **Assets:** run `./fetch-auth-assets.sh` and `./fetch-landing-assets.sh` (and the other `fetch-*-assets.sh` scripts) from the repo root while their links are valid. Nothing for login, signup or landing needs a manual export any more; `client/public/images/ASSETS.md` has the by-hand steps.
- Figma shows a **Name** field on a *login* form. Probably a design slip. It is rendered as designed and is optional in the zod schema; it is not sent to the API. Ask the owner.
- Invented (not in Figma): hover color, error color/states, loading label "Logging in…", toast copy.
- Divider lines ("or") are CSS 1px rules in `line` color, not the exported SVG stroke.
- Footer copy fixed from the design's `2026 Wallecta , All Rights Reserved.` to `{current year} Wallecta, All Rights Reserved.` (removed stray space; year is dynamic).
- Social buttons only show a "coming soon" toast. The login service posts to `/auth/login` on a server that does not exist yet (the call will fail with a friendly toast).
- Links to pages that do not exist yet: `/forgot-password`, `/terms`. Post-login redirect (`/dashboard`) is a TODO comment in `login-form.tsx`.
- Social button content is centered; Figma has it a few px off-center (Google 4px, Apple 6px). Intentional simplification.
- Left form column is offset with `xl:pl-[102px]` so the form sits at x=170 at 1440px wide, matching the design.

## 7. Rules for the next pages

- Auth-style pages (forgot/reset password, OTP): put them in `src/app/(auth)/<route>/page.tsx` and compose `<AuthShell art={...}>` with `AuthHeader`, `OrDivider`, `FieldError`, `PasswordInput`. Put page-specific artwork in its own `*-art.tsx`. Reuse `Button`, `Input`, `Label`, `Checkbox`; add new primitives to `components/ui` only when a page needs them.
- App pages after login (dashboard etc.): new route group, e.g. `(app)`, with its own layout.
- Keep text real (from the design), semantic HTML (`main`, `header`, `nav`, `section`, `h1` once per page), and responsive down to 360px.
- Do not add libraries without a reason; prefer what is already installed.
- Do not commit `.env*` (only `.env.example`), `node_modules`, `.next`.

## 8. Suggested commit message for the initial push

```
feat(client): scaffold Next.js 16 app and build login page

- add client/ (Next 16, React 19, Tailwind v4, TS 6) and empty server/
- add Wallecta design tokens, Sora font, shadcn-style ui primitives
- build /login from Figma (reusable auth shell, brand panel, validated form)
- add asset export guide and CONTINUE.md handoff
```
