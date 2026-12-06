'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { insertNote, removeNote, saveNote } from '@/lib/notes';

export type NoteFormState = { error: string | null; title: string; isPublic: boolean };

const MAX_CONTENT_BYTES = 1_000_000;

const INVALID_CONTENT = 'Note content is invalid.';

// Shape errors inside the doc are reported to the user as INVALID_CONTENT (see parseNoteForm).
const tiptapDoc = z.looseObject({
  type: z.literal('doc'),
  content: z.array(z.looseObject({ type: z.string() })).optional(),
});

const noteInput = z.object({
  title: z
    .string()
    .trim()
    .max(200, 'Title must be 200 characters or fewer.')
    .transform((t) => t || 'Untitled'),
  content: z
    .string()
    .max(MAX_CONTENT_BYTES, 'Note is too large.')
    .transform((raw, ctx) => {
      try {
        return JSON.parse(raw) as unknown;
      } catch {
        ctx.addIssue({ code: 'custom', message: INVALID_CONTENT });
        return z.NEVER;
      }
    })
    .pipe(tiptapDoc),
});

const noteId = z.string().min(1).max(100);

type ParsedNote =
  | { ok: true; title: string; content: unknown; isPublic: boolean }
  | { ok: false; state: NoteFormState };

function parseNoteForm(formData: FormData): ParsedNote {
  const rawTitle = String(formData.get('title') ?? '');
  // Unchecked checkboxes are omitted from FormData; checked ones send "on".
  const isPublic = formData.get('isPublic') === 'on';
  const parsed = noteInput.safeParse({ title: rawTitle, content: formData.get('content') ?? '' });

  if (!parsed.success) {
    const [issue] = parsed.error.issues;
    // Any content issue other than the size cap gets one friendly message.
    const error =
      issue.path[0] === 'content' && issue.code !== 'too_big' ? INVALID_CONTENT : issue.message;
    return { ok: false, state: { error, title: rawTitle, isPublic } };
  }
  return { ok: true, ...parsed.data, isPublic };
}

async function requireSessionUserId(): Promise<string> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect('/authenticate');
  return session.user.id;
}

export async function createNote(_prev: NoteFormState, formData: FormData): Promise<NoteFormState> {
  const userId = await requireSessionUserId();

  const input = parseNoteForm(formData);
  if (!input.ok) return input.state;

  insertNote(userId, input.title, input.content, input.isPublic);
  revalidatePath('/dashboard');
  redirect('/dashboard');
}

/** Bind the note id: `updateNote.bind(null, id)`. Ownership is enforced in SQL. */
export async function updateNote(
  id: string,
  _prev: NoteFormState,
  formData: FormData,
): Promise<NoteFormState> {
  const userId = await requireSessionUserId();

  const input = parseNoteForm(formData);
  if (!input.ok) return input.state;

  const parsedId = noteId.safeParse(id);
  if (
    !parsedId.success ||
    !saveNote(parsedId.data, userId, input.title, input.content, input.isPublic)
  ) {
    return {
      error: 'Note not found.',
      title: String(formData.get('title') ?? ''),
      isPublic: input.isPublic,
    };
  }

  revalidatePath('/dashboard');
  revalidatePath(`/notes/${parsedId.data}`);
  redirect(`/notes/${parsedId.data}`);
}

/** Bind the note id: `deleteNote.bind(null, id)`. Ownership is enforced in SQL. */
export async function deleteNote(id: string): Promise<void> {
  const userId = await requireSessionUserId();

  const parsedId = noteId.safeParse(id);
  if (parsedId.success) removeNote(parsedId.data, userId);

  // Missing or not-owned notes end up in the same place: nothing to show.
  revalidatePath('/dashboard');
  redirect('/dashboard');
}
