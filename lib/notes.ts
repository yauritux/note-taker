import type { JSONContent } from '@tiptap/react';
import { db } from '@/lib/db';

export type NoteSummary = {
  id: string;
  title: string;
  isPublic: boolean;
  updatedAt: string;
};

export type Note = NoteSummary & { content: JSONContent; publicSlug: string | null };

/** A publicly shared note: only what a guest may see. */
export type SharedNote = { title: string; content: JSONContent; updatedAt: string };

type NoteSummaryRow = { id: string; title: string; is_public: number; updated_at: string };
type NoteRow = NoteSummaryRow & { content: string; public_slug: string | null };
type SharedNoteRow = { title: string; content: string; updated_at: string };

const EMPTY_DOC: JSONContent = { type: 'doc', content: [] };

/** Notes owned by `userId`, newest first. `userId` must come from the session. */
export function listNotes(userId: string): NoteSummary[] {
  return db
    .query<NoteSummaryRow, [string]>(
      'SELECT id, title, is_public, updated_at FROM notes WHERE user_id = ? ORDER BY updated_at DESC, created_at DESC, id',
    )
    .all(userId)
    .map(toSummary);
}

/** The note `id` if it belongs to `userId` (from the session), else null. */
export function getNote(id: string, userId: string): Note | null {
  const row = db
    .query<NoteRow, [string, string]>(
      'SELECT id, title, content, is_public, public_slug, updated_at FROM notes WHERE id = ? AND user_id = ?',
    )
    .get(id, userId);
  return row
    ? { ...toSummary(row), content: parseContent(row.content), publicSlug: row.public_slug }
    : null;
}

/** The note shared under `slug`, or null if there is none or sharing is off. No auth: public fields only. */
export function getSharedNote(slug: string): SharedNote | null {
  const row = db
    .query<SharedNoteRow, [string]>(
      'SELECT title, content, updated_at FROM notes WHERE public_slug = ? AND is_public = 1',
    )
    .get(slug);
  return row
    ? { title: row.title, content: parseContent(row.content), updatedAt: row.updated_at }
    : null;
}

/** Inserts a note for `userId` and returns its id. */
export function insertNote(
  userId: string,
  title: string,
  content: unknown,
  isPublic: boolean,
): string {
  const id = crypto.randomUUID();
  db.query(
    'INSERT INTO notes (id, user_id, title, content, is_public, public_slug) VALUES (?, ?, ?, ?, ?, ?)',
  ).run(id, userId, title, JSON.stringify(content), isPublic ? 1 : 0, isPublic ? newSlug() : null);
  return id;
}

/**
 * Updates note `id` owned by `userId`. Returns false if no such note.
 * Sharing on keeps the existing slug (or creates one); sharing off clears it, so old links die for good.
 */
export function saveNote(
  id: string,
  userId: string,
  title: string,
  content: unknown,
  isPublic: boolean,
): boolean {
  const flag = isPublic ? 1 : 0;
  const { changes } = db
    .query(
      `UPDATE notes
       SET title = ?, content = ?, is_public = ?,
           public_slug = CASE WHEN ? = 1 THEN COALESCE(public_slug, ?) ELSE NULL END,
           updated_at = datetime('now')
       WHERE id = ? AND user_id = ?`,
    )
    .run(title, JSON.stringify(content), flag, flag, newSlug(), id, userId);
  return changes > 0;
}

/** Unguessable public slug (CSPRNG-backed UUID v4). */
function newSlug(): string {
  return crypto.randomUUID();
}

/** Deletes note `id` owned by `userId`. Returns false if no such note. */
export function removeNote(id: string, userId: string): boolean {
  const { changes } = db.query('DELETE FROM notes WHERE id = ? AND user_id = ?').run(id, userId);
  return changes > 0;
}

function toSummary(row: NoteSummaryRow): NoteSummary {
  return {
    id: row.id,
    title: row.title,
    isPublic: row.is_public === 1,
    updatedAt: row.updated_at,
  };
}

function parseContent(raw: string): JSONContent {
  try {
    const parsed: unknown = JSON.parse(raw);
    return isDoc(parsed) ? parsed : EMPTY_DOC;
  } catch {
    return EMPTY_DOC;
  }
}

function isDoc(value: unknown): value is JSONContent {
  return (
    typeof value === 'object' && value !== null && (value as { type?: unknown }).type === 'doc'
  );
}
