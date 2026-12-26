# Wallecta client conventions

Two people (and their AI assistants) build this app. Every page should read as if one person wrote it.
Read this before adding or changing a page. If you need to break a rule, change this file in the same PR.

## 1. Where things go

```
src/
  app/(app)/<route>/page.tsx     signed-in pages (shared sidebar and header)
  app/(auth)/<route>/page.tsx    sign-in pages (compose <AuthShell>)
  components/<feature>/          code used by one feature
  components/app/                shared between signed-in pages
  components/ui/                 form primitives (button, input, label...)
  lib/                           cn, shared class strings, zod schemas (validations/)
  services/                      API calls, one file per feature
public/images/<feature>/         exported Figma assets
```

Routes already linked in the sidebar: `/dashboard`, `/wallet`, `/gift-cards`, `/crypto`, `/airtime`,
`/transactions`, `/referrals`, `/support`, `/settings`, `/profile`. Use these exact paths.

Files are kebab-case. Components and types are PascalCase, named exports (only `page.tsx` and
`layout.tsx` use default exports). Import with `@/...` across folders and `./` inside a feature folder.

### Files inside a feature

One section per file, named after the component it exports. Follow `components/crypto/`,
`components/dashboard/` and `components/profile/`.

| File | Holds |
|---|---|
| `<section>.tsx` | one section, e.g. `portfolio-summary.tsx` exports `PortfolioSummary` |
| `data.ts` | typed sample data used by more than one section |
| `styles.ts` | class strings shared inside this feature only |

Data used by one section can stay at the top of its file, with a "replace with API data" comment.
Add `"use client"` only to files that use state, effects or handlers.

### Inside a section

```tsx
/** Figma 12:345. */
export function DataPlans() {
  return (
    <section aria-labelledby="data-plans" className={cn(card, "px-[18px] py-3.5")}>
      <div className="flex items-center justify-between gap-2">
        <h2 id="data-plans" className="text-xs font-semibold leading-[18px] text-navy">Data Plans</h2>
        <Link href="/transactions" className="text-[10px] text-brand">View all</Link>
      </div>
    </section>
  );
}
```

## 2. Page recipe

`page.tsx` only sets metadata and arranges sections:

```tsx
import type { Metadata } from "next";
import { DataPlans } from "@/components/airtime/data-plans";
import { Hero } from "@/components/airtime/hero";
import { SecurityNote } from "@/components/airtime/security-note";

export const metadata: Metadata = { title: "Airtime & Data" };

/** Figma 12:300. Two columns from xl. */
export default function AirtimePage() {
  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,657fr)_minmax(0,433fr)]">
      <div className="grid min-w-0 grid-cols-1 gap-3.5">
        <Hero />
        <DataPlans />
      </div>
      <div className="grid min-w-0 grid-cols-1 content-start gap-2.5">
        <SecurityNote />
      </div>
    </div>
  );
}
```

The node ids, names and column numbers above are examples: take yours from your Figma frame.

- **Every stacked grid needs `grid-cols-1`.** Without it a wide table stretches the whole page on phones.
- Do not add your own sidebar, header, `<main>` or page padding. `AppShell` provides them.

## 3. Reuse before writing

| Need | Use |
|---|---|
| Card surface | `card` from `@/lib/styles`, as `cn(card, "...")` |
| Input / select control | `control` from `@/lib/styles`, as `cn(control, "...")` (`rounded-control`, `12px`); wrap `<select>` with `appearance-none` + `ChevronDown` |
| Merging classes | `cn` from `@/lib/utils` |
| Deposit/withdraw table | `TransactionsTable` from `@/components/app/transactions-table` |
| Completed / Processing / Failed | `StatusBadge` from `@/components/app/status-badge` |
| Percent up or down | `Change` from `@/components/app/change` |
| Blue balance card | `BalanceCard` from `@/components/wallet/balance-card` |
| Form controls | `@/components/ui/*` |
| Toasts | `toast` from `sonner` |
| API calls and error text | `api`, `getErrorMessage` from `@/services/api` |

If a second page needs something, move it to `components/app/` instead of copying it.
`Button` and `Input` are currently sized for the auth pages (56px). The first app page that needs a
compact one should add a `size` variant there, not restyle it inline.

## 4. Styling

Tailwind v4. Tokens live in `src/app/globals.css`; there is no `tailwind.config.js`.

**Colors:** `brand`, `navy` (headings, body on app pages), `surface` (tinted panels), `canvas`
(cards), `success`, `danger`, `warning`, `pending`, `lavender`, `line`, `ink-strong` (amounts),
`danger-strong`, `gain` (percent on blue).
A color used twice becomes a token in `globals.css`. Avoid new hex values in components.

**Fonts:** Sora is the default. `font-menu` (Manrope) for the sidebar and eyebrows.
`font-amount font-bold` (Space Grotesk) for money and rates.

**App page type scale**

| Element | Classes |
|---|---|
| Card title | `text-xs font-semibold leading-[18px]` |
| Body, helper text | `text-[10px]` |
| Badge, tiny meta | `text-[8px]` (do not go smaller, even if Figma does) |
| Eyebrow above page title | `font-menu text-xs font-medium` |
| Page title | `font-semibold` or `font-bold`, size as in the frame; one `h1` per page |

**Common patterns**

```tsx
// Icon in a circle
<span className="grid size-12 place-items-center rounded-full bg-brand/10 text-brand">
  <Icon className="size-5" aria-hidden />
</span>

// Compact primary button
<button type="button" className="flex h-9 items-center justify-center gap-3 rounded-lg bg-brand px-4 text-xs font-semibold text-white">
  Label <ArrowRight className="size-4" aria-hidden />
</button>
```

If a frame's cards differ from `card` (radius, border), override it: `cn(card, "border-brand/20")`.

Icons come from `lucide-react`. Images use `next/image`.

## 5. Responsive and accessible

- Works from 360px wide with no sideways page scroll. Check 390, 1024, 1280 and 1440.
- Tables: wrap in `overflow-x-auto` and give the table a `min-w-[...]`.
- When a layout depends on a column's width, not the screen's, use `@container` and `@min-[...]:`.
- No absolute positioning for layout (decoration only). Section heights from Figma are `min-h-*`.
- `<button type="button">` for actions, `<Link>` for navigation.
- Icon-only buttons need `aria-label`; decorative icons `aria-hidden`; decorative images `alt=""`.
- Toggles and tabs use `aria-pressed`. Table headers use `scope="col"`.

## 6. Data and forms

- Type your data. Keep amounts as they appear in the design until the API exists.
- Forms: React state plus a zod schema in `lib/validations/<feature>.ts`; follow
  `components/auth/login-form.tsx` for errors and focus. No form libraries.
- Requests go in `services/<feature>.ts`, never directly in a component.

## 7. Figma

- Auth and landing frames: file `XU5gND1ZNmAXnyBAGucPpp`. App frames: `QOO2CoD2JYMiHX3jEChfoX`.
- Read the frame before coding. Copy its text. Fix obvious typos and list them in your handoff.
- Never commit temporary `figma.com/api/mcp/asset` links. Save files under `public/images/<feature>/`
  and add rows to `public/images/ASSETS.md`.
- Add `docs/handoff/<page>.md`: done, remaining, questions for the designer, differences from Figma.

## 8. Working together

- One branch per page. Pull `main` before starting and before opening a PR.
- These files are shared, so tell each other before editing them: `globals.css`, `lib/`,
  `components/app/`, `components/ui/`, `app/(app)/layout.tsx`, `ASSETS.md`, `package.json`.
- Commits: `feat(client): ...`, `fix(app): ...`, `refactor(auth): ...`, `docs: ...`
- Do not add a dependency without agreeing first.
- Before pushing: `npm run typecheck && npm run lint && npm run build`.

## Older code that does not follow this yet

Do not copy these; tidy them when you next touch the file:

- `wallet/sections.tsx` and `gift-cards/sections.tsx`, `aside.tsx` hold several sections each.
- `` `${card} ...` `` template strings (use `cn`).
- `card` imported from `wallet/sections` (import from `@/lib/styles`).
- `profile/styles.ts` repeats the card shadow instead of building on `card`.
- Raw hex colors, and hand-written up arrows instead of `Change`.
