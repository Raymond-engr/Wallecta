# Legal pages: what must happen before launch

The four legal pages are **drafts** written from the product's real behaviour. A Nigerian lawyer
must review and finish them before they go live. Until then each page shows a "Draft" notice.

| Page | Route | Text |
|---|---|---|
| Terms of Service | `/terms` | `src/content/legal/terms.ts` |
| Privacy Policy | `/privacy` | `src/content/legal/privacy.ts` |
| AML and KYC Policy | `/aml-kyc` | `src/content/legal/aml-kyc.ts` |
| Refund Policy | `/refund-policy` | `src/content/legal/refund-policy.ts` |

The signup page and the footer already link to `/terms`, `/privacy` and `/aml-kyc`. **Add a
"Refund Policy" link to the footer** (`src/components/landing/site-footer.tsx`, the Legal column).

## To fill in (search the folder for `[`)

- Company facts in `src/content/legal/entity.ts`: legal name, CAC number, address, support,
  data-protection and compliance emails, courts location. One edit updates every page.
- `customerFundsStatement`: how customer money is held. It depends on the licensing route the owner
  chooses (backend `docs/DECISIONS.md`, gate L-01). **Do not publish a claim about being licensed,
  regulated or insured unless it is true.**
- Items marked `[COUNSEL TO CONFIRM]` or `[COUNSEL TO COMPLETE]`: retention periods, named service
  providers, sanctions and politically-exposed-person screening, dispute resolution (courts or
  arbitration), cookie and analytics tools, the refund request window and reply time.

## Switching the draft notice off

Set `NEXT_PUBLIC_LEGAL_REVIEWED=true` in the production environment **only after** the lawyer has
approved the text and no `[` placeholder is left. The notice disappears from all four pages.

## Facts in the text that must stay true

Change the page when the product changes. In particular:

- Card-funded money cannot be withdrawn, sent to users, or used for gift cards, crypto or virtual cards (Terms section 6).
- The bonus balance is spendable on airtime, data, electricity and TV only.
- The PIN has 4 digits and locks for 30 minutes after 5 wrong tries; email codes have 6 digits.
- A Processing order is neither refunded nor charged again until the partner confirms (Terms 8, Refund 2).
- Physical gift cards are not accepted; crypto is main-site only and non-custodial.
- Update `updated` in the content file whenever the text changes.

## For the frontend developer

The structure, headings, anchors and the contents list are final. The look is yours: spacing, a
sticky contents column on wide screens, and how the header and footer sit on these pages. Do not
edit the wording; ask the owner.
