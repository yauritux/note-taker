import { cache } from 'react';
import { notFound } from 'next/navigation';
import { getNote } from '@/lib/notes';
import { requireUser } from '@/lib/session';

/** Owned note or 404 (same response for missing and not-owned); deduped per request. */
export const loadNote = cache(async (id: string) => {
  const user = await requireUser();
  const note = getNote(id, user.id);
  if (!note) notFound();
  return note;
});
