<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Media & Visual Assets

When creating new components or screens, refer to [`MEDIA_ASSETS.md`](./MEDIA_ASSETS.md) for a complete map of available images, SVGs, brand/coin/network logos, and reusable visual components in the project.

- Using an existing asset from `MEDIA_ASSETS.md` is **optional, not mandatory** — only pick an asset when it is a **best fit** for the component or screen you are building.
- For standard UI icons, prefer `lucide-react`. For new bespoke artwork not covered in `MEDIA_ASSETS.md`, export into `public/images/<feature>/` (following `CONVENTIONS.md` and `public/images/ASSETS.md`) and update `MEDIA_ASSETS.md` if shared.
