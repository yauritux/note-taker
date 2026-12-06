# Technical Specification: Note Taking Web App

## 1. Overview

This document outlines the technical specification for a web-based Note Taking application. The application allows authenticated users to create, manage, and publicly share rich-text notes. The system is designed to be lightweight, leveraging modern web standards, Bun's high-performance runtime, and a local SQLite database.

## 2. Tech Stack

| Concern           | Choice                                          |
| ----------------- | ----------------------------------------------- |
| Framework         | Next.js (App Router)                            |
| Runtime & Tooling | Bun, TypeScript                                 |
| Styling           | Tailwind CSS                                    |
| Authentication    | better-auth                                     |
| Rich Text Editor  | TipTap                                          |
| Database          | SQLite (via Bun's built-in `bun:sqlite` client) |
| Data Format       | TipTap JSON (stored as `TEXT` in SQLite)        |

> **Note:** `bun:sqlite` is only available when the app runs on the Bun runtime. Next.js must therefore be started with `bun --bun next dev` / `bun --bun next start` (not plain `next dev`, which runs on Node.js).

## 3. Data Model & Database Schema

The database contains two groups of tables:

1. **Auth tables** (`user`, `session`, `account`, `verification`) — owned and managed by better-auth. Their structure is dictated by the library and must not be altered by hand.
2. **Application tables** (`notes`) — owned by this app and created with raw SQL.

All tables live in the same SQLite file (`data/notes.db`) and share a single `bun:sqlite` connection, so `notes.user_id` can reference `user.id` with a real foreign key.

### 3.1 Auth Tables (managed by better-auth)

better-auth requires the following core schema. Column names are **camelCase** (better-auth's default), booleans are stored as `INTEGER` (`0`/`1`) and dates as `DATE` values, which SQLite stores as text.

#### `user`

| Column          | Type    | Constraints      | Description                        |
| --------------- | ------- | ---------------- | ---------------------------------- |
| `id`            | TEXT    | PRIMARY KEY      | Unique user identifier             |
| `name`          | TEXT    | NOT NULL         | Display name                       |
| `email`         | TEXT    | NOT NULL, UNIQUE | Email address used to sign in      |
| `emailVerified` | INTEGER | NOT NULL         | Boolean: whether email is verified |
| `image`         | TEXT    |                  | Avatar URL (optional)              |
| `createdAt`     | DATE    | NOT NULL         | Account creation time              |
| `updatedAt`     | DATE    | NOT NULL         | Last update time                   |

#### `session`

| Column      | Type | Constraints              | Description                      |
| ----------- | ---- | ------------------------ | -------------------------------- |
| `id`        | TEXT | PRIMARY KEY              | Unique session identifier        |
| `expiresAt` | DATE | NOT NULL                 | Session expiry time              |
| `token`     | TEXT | NOT NULL, UNIQUE         | Session token (stored in cookie) |
| `createdAt` | DATE | NOT NULL                 | Session creation time            |
| `updatedAt` | DATE | NOT NULL                 | Last update time                 |
| `ipAddress` | TEXT |                          | Client IP address (optional)     |
| `userAgent` | TEXT |                          | Client user agent (optional)     |
| `userId`    | TEXT | NOT NULL, FK → `user.id` | Owning user (cascade on delete)  |

#### `account`

Links a user to an authentication method. For email/password sign-in, `providerId` is `credential` and the hashed password is stored in `password`.

| Column                  | Type | Constraints              | Description                                         |
| ----------------------- | ---- | ------------------------ | --------------------------------------------------- |
| `id`                    | TEXT | PRIMARY KEY              | Unique account identifier                           |
| `accountId`             | TEXT | NOT NULL                 | Account ID at the provider (user ID for credential) |
| `providerId`            | TEXT | NOT NULL                 | Provider ID (e.g. `credential`, `github`)           |
| `userId`                | TEXT | NOT NULL, FK → `user.id` | Owning user (cascade on delete)                     |
| `accessToken`           | TEXT |                          | OAuth access token (optional)                       |
| `refreshToken`          | TEXT |                          | OAuth refresh token (optional)                      |
| `idToken`               | TEXT |                          | OIDC ID token (optional)                            |
| `accessTokenExpiresAt`  | DATE |                          | Access token expiry (optional)                      |
| `refreshTokenExpiresAt` | DATE |                          | Refresh token expiry (optional)                     |
| `scope`                 | TEXT |                          | OAuth scopes granted (optional)                     |
| `password`              | TEXT |                          | Hashed password (credential provider only)          |
| `createdAt`             | DATE | NOT NULL                 | Creation time                                       |
| `updatedAt`             | DATE | NOT NULL                 | Last update time                                    |

#### `verification`

Stores short-lived tokens (email verification, password reset, etc.).

| Column       | Type | Constraints | Description           |
| ------------ | ---- | ----------- | --------------------- |
| `id`         | TEXT | PRIMARY KEY | Unique identifier     |
| `identifier` | TEXT | NOT NULL    | What the token is for |
| `value`      | TEXT | NOT NULL    | Token value           |
| `expiresAt`  | DATE | NOT NULL    | Expiry time           |
| `createdAt`  | DATE | NOT NULL    | Creation time         |
| `updatedAt`  | DATE | NOT NULL    | Last update time      |

#### Creating the auth tables

Do **not** hand-write the auth DDL. Use the better-auth CLI, which reads `lib/auth.ts` and creates or updates the tables to match the installed library version (including any tables added by plugins):

```bash
bunx @better-auth/cli migrate      # apply schema directly to data/notes.db
# or
bunx @better-auth/cli generate     # emit a SQL file to review/commit first
```

The tables above are the reference shape for a v1 setup with email/password only; the CLI output is the source of truth.

### 3.2 Application Schema (Raw SQL)

The `notes` table is initialized using Bun's `bun:sqlite` with raw SQL statements. Because it references `user`, it must be created **after** the better-auth migration has run.

```sql
-- Enable foreign keys (must be set on every connection)
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS notes (
    id          TEXT PRIMARY KEY,                       -- UUID or nanoid
    user_id     TEXT NOT NULL,                          -- References better-auth "user"."id"
    title       TEXT NOT NULL DEFAULT 'Untitled',
    content     TEXT NOT NULL DEFAULT '{}',             -- TipTap JSON stringified
    is_public   INTEGER NOT NULL DEFAULT 0,             -- 0 = private, 1 = public
    public_slug TEXT UNIQUE,                            -- Random string for public URL
    created_at  TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at  TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES "user"(id) ON DELETE CASCADE
);

-- Index for faster lookups by user
-- (public_slug already has an implicit index from its UNIQUE constraint)
CREATE INDEX IF NOT EXISTS idx_notes_user_id ON notes(user_id);
```

> **Naming convention:** the app's own table uses `snake_case` columns, while better-auth tables use `camelCase`. Keep this split; do not rename better-auth columns. `"user"` is quoted because `user` is a keyword in some SQL dialects.

### 3.3 Data Handling

- **JSON Storage:** TipTap's document state is a JSON object. It is serialized (`JSON.stringify`) before insertion/update and parsed (`JSON.parse`) upon retrieval.
- **Timestamps:** `notes` timestamps are stored as text using SQLite's `datetime('now')` (UTC, format `YYYY-MM-DD HH:MM:SS`). better-auth manages its own timestamps.

## 4. TipTap Editor Configuration

The editor is configured to strictly enforce the requested formatting capabilities using TipTap's `StarterKit` and specific extensions.

### 4.1 Allowed Extensions

```typescript
import { useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';

const editor = useEditor({
  extensions: [
    StarterKit.configure({
      heading: {
        levels: [1, 2, 3], // Restrict to H1, H2, H3
      },
      // The following are included in StarterKit by default:
      // - Bold, Italic
      // - Code (Inline)
      // - CodeBlock (Code Snippets)
      // - BulletList
      // - HorizontalRule
    }),
  ],
  editorProps: {
    // Add custom Tailwind classes for the editor content if needed
  },
});
```

### 4.2 Toolbar UI

The custom toolbar component exposes buttons for:

- **Text Style:** Bold, Italic, Inline Code
- **Headings:** H1, H2, H3, Normal Text (Paragraph)
- **Blocks:** Bullet List, Code Snippet (CodeBlock), Horizontal Separator

## 5. Application Routing & UI

Built using the Next.js App Router.

### 5.1 Public Routes

| Route                | Description                                                                                                                                                        |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/authenticate`      | Single email + password form (sign in or sign up) calling the better-auth client (`authClient.signIn.email` / `authClient.signUp.email`). better-auth ships no UI. |
| `/share/[slug]`      | Public read-only view of a shared note. Renders the TipTap JSON using `@tiptap/react`'s `EditorContent` with `editable: false`.                                    |
| `/api/auth/[...all]` | better-auth route handler (sign-in, sign-up, sign-out, session). See Section 7.                                                                                    |

### 5.2 Protected Routes (Requires Authentication)

| Route              | Description                                                                                                                                    |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `/dashboard`       | Dashboard. Lists all notes owned by the authenticated user: title, updated date, public/private status. `/` redirects here (`next.config.ts`). |
| `/notes/new`       | Form with a title input and the TipTap editor; submitting calls `createNote` and returns to `/dashboard`.                                      |
| `/notes/[id]`      | Read-only view of the note with Edit, Delete (confirmation `<dialog>`) and, later, a "Share" toggle.                                           |
| `/notes/[id]/edit` | Title input and TipTap editor pre-filled with the note; submitting calls `updateNote`.                                                         |

## 6. API & Server Actions

Mutations and data fetching are handled via Next.js Server Actions to ensure type safety and direct database access without exposing a REST API layer.

### 6.1 Database Connection

A singleton database connection is established in a shared utility file and shared by both the app and better-auth.

```typescript
// lib/db.ts
import { Database } from 'bun:sqlite';

// Bun's SQLite is synchronous and highly performant
export const db = new Database('data/notes.db', { create: true });
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');
```

### 6.2 Core Server Actions

All actions must verify the user via better-auth's server-side session helper to ensure authorization (users can only modify their own notes). The user ID is always taken from the session, never from client input.

- **`createNote(prevState, formData)`** — `useActionState` action. Validates `title` (trimmed, ≤ 200 chars, empty → `Untitled`) and `content` (TipTap doc JSON, ≤ ~1 MB) with zod, inserts the note for the session user with `crypto.randomUUID()`, then `revalidatePath('/dashboard')` and redirects there. Returns `{ error, title }` on invalid input.
- **`updateNote(noteId, prevState, formData)`** — `useActionState` action bound with `updateNote.bind(null, id)`. Same validation as `createNote`; updates title, stringified JSON content and `updated_at` (`WHERE id = ? AND user_id = ?`), then redirects to `/notes/[id]`. Returns `{ error, title }` on invalid input or a missing note.
- **`deleteNote(noteId: string)`** — Deletes the note (`WHERE id = ? AND user_id = ?`) after a confirmation `<dialog>` on the viewing page, then redirects to `/dashboard`.
- **`togglePublicShare(noteId: string, isPublic: boolean)`**
  - If `true`: generates a unique `public_slug` (if not already present) and sets `is_public = 1`.
  - If `false`: sets `is_public = 0` and optionally clears `public_slug`.

#### Example Raw SQL Action

```typescript
'use server';

import { db } from '@/lib/db';
import { auth } from '@/lib/auth'; // better-auth instance
import { headers } from 'next/headers';

export async function updateNoteAction(noteId: string, title: string, content: object) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) throw new Error('Unauthorized');

  // Parameterized query to prevent SQL injection
  const stmt = db.prepare(`
    UPDATE notes
    SET title = ?, content = ?, updated_at = datetime('now')
    WHERE id = ? AND user_id = ?
  `);

  stmt.run(title, JSON.stringify(content), noteId, session.user.id);
}
```

## 7. Authentication & Authorization

- **Library:** better-auth, using the email & password method.
- **Database:** better-auth is given the same `bun:sqlite` `Database` instance from `lib/db.ts`, so auth tables and `notes` live in one file.
- **Session Management:** Cookie-based sessions (rows in the `session` table, token in an HTTP-only cookie).

### 7.1 Server Configuration

```typescript
// lib/auth.ts
import { betterAuth } from 'better-auth';
import { nextCookies } from 'better-auth/next-js';
import { db } from '@/lib/db';

export const auth = betterAuth({
  database: db,
  emailAndPassword: {
    enabled: true,
  },
  plugins: [nextCookies()], // lets Server Actions set auth cookies; keep last
});
```

Required environment variables (in `.env`, never committed):

- `BETTER_AUTH_SECRET` — random secret (32+ chars) used to sign cookies and tokens.
- `BETTER_AUTH_URL` — base URL of the app (e.g. `http://localhost:3000`).

### 7.2 Route Handler

```typescript
// app/api/auth/[...all]/route.ts
import { auth } from '@/lib/auth';
import { toNextJsHandler } from 'better-auth/next-js';

export const { GET, POST } = toNextJsHandler(auth);
```

### 7.3 Client

```typescript
// lib/auth-client.ts
import { createAuthClient } from 'better-auth/react';

export const authClient = createAuthClient();
```

### 7.4 Route Protection & Authorization

- **Middleware:** Next.js `middleware.ts` (`proxy.ts`) protects `/dashboard` and `/notes/*`, redirecting unauthenticated users to `/authenticate`. The middleware only performs an optimistic cookie check (`getSessionCookie` from `better-auth/cookies`); it is not a security boundary. Each protected page calls `requireUser()` (`lib/session.ts`) itself; no layout-level guard.
- **Server-Side AuthZ:** Every page and Server Action that reads or writes a note must validate the session with `auth.api.getSession()` and include `AND user_id = ?` in its SQL `WHERE` clause to prevent Insecure Direct Object Reference (IDOR) vulnerabilities.

## 8. Security Considerations

### Cross-Site Scripting (XSS)

TipTap stores data as a structured JSON object, not raw HTML. When rendering the note (especially on the public `/share/[slug]` route), use TipTap's `EditorContent` component, which safely parses the JSON into DOM nodes. Do **not** use `dangerouslySetInnerHTML` with the raw JSON.

### SQL Injection

Because we are using raw SQL with `bun:sqlite`, never use string interpolation for query values. Always use parameterized queries (`?` placeholders) as shown in Section 6.2.

### Un-guessable Public URLs

The `public_slug` must be generated using a cryptographically secure random generator (e.g. `crypto.randomUUID()` or a 16+ char nanoid) to prevent enumeration attacks on private notes.

### Database File Security

Keep `notes.db` in a `data/` folder outside the Next.js `public/` directory, and add `data/` (and `*.db`, `*.db-wal`, `*.db-shm`) to `.gitignore` so it is never served to the client or committed. The database holds password hashes and session tokens.

### Auth Secrets

`BETTER_AUTH_SECRET` must be kept out of version control and rotated if leaked; rotating it invalidates existing sessions.

## 9. Future Considerations (Out of Scope for v1)

- **Real-time Collaboration:** WebSockets/Yjs for multi-user editing.
- **Soft Deletes:** Moving notes to a "Trash" folder instead of hard deleting.
- **Full-Text Search:** Implementing SQLite's FTS5 virtual tables for searching note contents.
- **File/Image Attachments:** Uploading images to object storage and embedding them in the TipTap editor.
- **OAuth Providers:** Social sign-in (GitHub, Google) via better-auth, which uses the existing `account` table.
