# Wallecta

Monorepo for the Wallecta app.

| Folder    | What it is                                              |
|-----------|---------------------------------------------------------|
| `client/` | Next.js 16 (App Router) + TypeScript + Tailwind CSS v4  |
| `server/` | Empty for now: API will live here                       |

## Run the client

```bash
cd client
cp .env.example .env.local
npm install
npm run dev        # http://localhost:3000  (redirects to /login)
```

Other scripts: `npm run typecheck`, `npm run lint`, `npm run build`.

Before the login page looks right, add the Figma exports listed in
[`client/public/images/ASSETS.md`](client/public/images/ASSETS.md).

Before writing code, read [`client/CONVENTIONS.md`](client/CONVENTIONS.md).
Working on this with an AI assistant or picking it up later? Read [`CONTINUE.md`](CONTINUE.md) too.
