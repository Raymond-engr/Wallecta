# API contract

The exact shape of every backend route that exists, kept by the backend developer. The frontend
builds against it now and connects to the real API later with no surprises.

## Rules

1. **Do not edit these files.** If something is wrong or missing, tell the backend developer. They
   change the contract in the same change that changes the server.
2. A module appears here **only after the backend for it is built and tested**. Until then the page
   keeps its own stub data (`src/lib/api-stubs.ts`) and is marked in `STATUS.md`.
3. Paths are relative to `/api/v1` (the base URL already ends in `/api/v1`).
4. Money is always a string with two decimals, for example `"1500.00"`. Never do arithmetic on it.
5. Every response uses the envelope `{ success, message, data, meta? }` or
   `{ success: false, message, error: { code, details?, data? } }`. Read errors by `error.code`.

## What each endpoint object holds

| Field | Meaning |
|---|---|
| `id`, `method`, `path` | Name, HTTP verb and path (`:id` is a path parameter). |
| `auth` | `none` or `access-token` (`Authorization: Bearer ...`). |
| `headers` | Headers to send besides the usual ones. |
| `body`, `query` | Zod schemas for the request. Use them to validate forms too. |
| `data` | Zod schema of `data` in the success response. |
| `successStatus` | `200`, `201` or `202` (`202` means accepted, not final). |
| `errors` | Error codes this route can return. Handle each one. |
| `notes` | Facts that are not in the types. Read them. |
| `example` | A realistic request body and response, safe to use as stub data. |

## Using it

```ts
import { contract, type BodyOf, type DataOf } from "@/contract";

type LoginArgs = BodyOf<typeof contract.auth.login>;
type LoginResult = DataOf<typeof contract.auth.login>;

// RTK Query
login: build.mutation<LoginResult, LoginArgs>({
  query: (body) => ({ url: contract.auth.login.path, method: contract.auth.login.method, body }),
}),

// A form
const result = contract.auth.register.body.safeParse(values);

// Offline stub: return the example instead of calling the network
const stub = contract.auth.login.example.data;
```

See `client/docs/CONTRACT_WIRING.md` for how the existing store, types and stubs map onto it.

## Check

After any change here run `npx tsx scripts/check-contract.ts`. It must print `0 problems`.

## Status

See `STATUS.md`.
