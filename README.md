# Note Taker

A note-taking web app with rich-text notes and public share links.

## Tech stack

- [Bun](https://bun.sh): runtime and package manager
- [Next.js 16](https://nextjs.org) (App Router), React 19, TypeScript (strict)
- Tailwind CSS v4
- [better-auth](https://www.better-auth.com) (email/password)
- [TipTap v3](https://tiptap.dev) rich-text editor
- SQLite via `bun:sqlite`
- zod

## Prerequisites

- [Bun](https://bun.sh) installed

## Setup

```bash
bun install
```

Create a `.env` file in the project root:

```bash
BETTER_AUTH_SECRET=<random string, 32+ chars>
BETTER_AUTH_URL=http://localhost:3000
# Optional, defaults to data/notes.db
DB_PATH=data/notes.db
```

## Development

```bash
bun run dev
```

Open [http://localhost:3000](http://localhost:3000).

> The app has to run on the Bun runtime because it uses `bun:sqlite`. The scripts already call `bun --bun next ...`, so don't start it with `npm` or `node`.

## Scripts

| Command              | Description                                  |
| -------------------- | -------------------------------------------- |
| `bun run dev`        | Start the dev server on :3000                |
| `bun run build`      | Production build                             |
| `bun run start`      | Start the production server                  |
| `bun run lint`       | Run ESLint                                   |
| `bun run format`     | Format the code with oxfmt                   |
| `bun run db:migrate` | Run database migrations (optional)           |
| `bunx tsc --noEmit`  | Type-check                                   |

## Database

Tables are created automatically when the server starts (`instrumentation.ts` → `lib/schema.ts`). You can also run `bun run db:migrate` by hand.

`@better-auth/cli` doesn't work here because it can't load `bun:sqlite`, so migrations run through `scripts/migrate.ts` instead.

## Project structure

- `app/`: routes (App Router), Server Actions
- `components/`: UI components (editor, renderer, header)
- `lib/`: database, auth, session helpers, note queries
- `scripts/`: maintenance scripts (migrations)
- `proxy.ts`: optimistic auth redirect for protected routes

See [`SPEC.md`](SPEC.md) for the full design: schema, routes, and security rules.

## Deployment

You need a host with the Bun runtime and a writable filesystem for the SQLite file:

```bash
bun install
bun run build
bun run start
```
