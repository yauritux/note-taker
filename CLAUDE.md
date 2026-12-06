# CLAUDE.md

We're building the app described in @SPEC.md. Read that file for general architectural tasks or to double-check the exact database structure, tech stack or application architecture.

Keep your replies extremely concise and focus on conveying the key information. No unnecessary fluff, no long code snippets.

Whenever working with any third-party library or something similar, you MUST look up the official documentation to ensure that you're working with up-to-date information.
Use the DocsExplorer subagent for efficient documentation lookup.

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project state

This is a note-taking web app being built from `SPEC.md`, which is the source of truth for the design (schema, routes, server actions, security rules). Read the relevant section before implementing a feature. Auth and DB access are done (`lib/db.ts`, `lib/auth.ts`, `lib/auth-client.ts`, `lib/session.ts` → `requireUser()`, `proxy.ts`, `/authenticate`). Built: `app/(app)/` route group (layout renders `components/header.tsx`; not an auth guard), dashboard note list (`lib/notes.ts`), `/notes/new` form + `createNote` (`app/(app)/notes/actions.ts`), reusable `components/note-editor.tsx`, read-only `/notes/[id]` view (`getNote` + `components/note-renderer.tsx`) with Edit/Delete, `/notes/[id]/edit` (shared `app/(app)/notes/note-form.tsx`, `updateNote`), delete via confirm `<dialog>` (`deleteNote`). Owned-note pages load through `app/(app)/notes/[id]/load-note.ts`. Public sharing: "Share publicly" checkbox in `note-form.tsx`, saved by `createNote`/`updateNote` (no separate `togglePublicShare`); the note view shows the link + `copy-link-button.tsx`; `/share/[slug]` (public, `getSharedNote`, `connection()` so it is never cached). Turning sharing off clears `public_slug`, so old links 404 for good and re-sharing issues a new slug.

Stack: Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, better-auth (email/password), TipTap v3, SQLite via `bun:sqlite`, zod. Package manager is **Bun** (`bun.lock`).

## Commands

```bash
bun install
bun --bun next dev      # dev server on :3000 — must run on the Bun runtime (see below)
bun --bun next build
bun --bun next start
bun run lint            # ESLint 9 flat config (next core-web-vitals + typescript)
bunx tsc --noEmit       # type-check

bun run db:migrate      # optional: tables are auto-created on server start (instrumentation.ts → lib/schema.ts)
```

`bun:sqlite` only exists on the Bun runtime; the `dev`/`build`/`start` scripts already use `bun --bun`. The `@better-auth/cli` can't load `bun:sqlite` (its jiti loader fails), so migrations go through `scripts/migrate.ts` instead.

There is no test framework set up yet.

## Architecture (from SPEC.md)

- **One SQLite file, one connection.** `lib/db.ts` exports a singleton `bun:sqlite` `Database` (with `PRAGMA foreign_keys = ON` and WAL). That same instance goes to better-auth (`lib/auth.ts`, `database: db`), so the auth tables and `notes` share one file and `notes.user_id` is a real FK to `"user"(id)`.
- **Table ownership.** The better-auth tables (`user`, `session`, `account`, `verification`) are created only by better-auth's migrator (`bun run db:migrate`), never by hand-written DDL, and their columns are camelCase. The app's `notes` table is raw SQL with snake_case columns and must be created _after_ the auth migration. Keep the naming split.
- **No REST layer.** All note reads and writes go through Server Actions (`createNote`, `updateNote`, `deleteNote`; sharing is saved by create/update) using raw parameterized SQL (`?` placeholders, never interpolation).
- **AuthZ pattern (required).** Every page and action that touches a note calls `auth.api.getSession({ headers: await headers() })`, takes the user ID only from the session, and includes `AND user_id = ?` in the SQL. `proxy.ts` (Next 16's name for middleware) does only an optimistic cookie check (`getSessionCookie`) for `/dashboard` and `/notes/*`. It is not a security boundary. Protected pages each call `requireUser()` (per-route, never in a layout); successful auth redirects to `/dashboard`, and `/` redirects there via `next.config.ts`.
- **Note content** is TipTap JSON, stored with `JSON.stringify` in a TEXT column and parsed on read. Render read-only views with the custom JSX renderer `components/note-renderer.tsx` (shares `.tiptap` styles in `globals.css`), never `dangerouslySetInnerHTML`.
- **Editor** uses StarterKit with headings limited to H1–H3. Toolbar: bold, italic, inline code, H1/H2/H3/paragraph, bullet list, code block, horizontal rule.
- **Public sharing.** `public_slug` must come from a cryptographically secure source (`crypto.randomUUID()` or a 16+ char nanoid).
- **Auth wiring.** Route handler at `app/api/auth/[...all]/route.ts` (`toNextJsHandler(auth)`), client at `lib/auth-client.ts` (`createAuthClient` from `better-auth/react`), and the `nextCookies()` plugin goes last in the plugins array. A single `/authenticate` page (email + password only) is a custom form for both sign-in and sign-up (better-auth ships no UI).
- Path alias: `@/*` → repo root.

## Environment

`.env` (gitignored via `.env*`) needs `BETTER_AUTH_SECRET` (32+ chars) and `BETTER_AUTH_URL`. Optional `DB_PATH` (default `data/notes.db`). `data/` and `*.db*` files are gitignored.
