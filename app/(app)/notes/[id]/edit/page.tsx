import type { Metadata } from 'next';
import { updateNote } from '../../actions';
import NoteForm from '../../note-form';
import { loadNote } from '../load-note';

export async function generateMetadata({
  params,
}: PageProps<'/notes/[id]/edit'>): Promise<Metadata> {
  const { id } = await params;
  const note = await loadNote(id);
  return { title: `Edit: ${note.title}` };
}

export default async function EditNotePage({ params }: PageProps<'/notes/[id]/edit'>) {
  const { id } = await params;
  const note = await loadNote(id);

  return (
    <main className='mx-auto w-full max-w-3xl space-y-6 px-4 py-10'>
      <h1 className='text-3xl font-semibold tracking-tight'>Edit note</h1>
      <NoteForm
        action={updateNote.bind(null, note.id)}
        initialTitle={note.title}
        initialContent={note.content}
        initialIsPublic={note.isPublic}
        submitLabel='Save changes'
        cancelHref={`/notes/${note.id}`}
      />
    </main>
  );
}
