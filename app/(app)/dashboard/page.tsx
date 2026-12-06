import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/session';
import { listNotes, type NoteSummary } from '@/lib/notes';
import { dateFormat, toIso } from '@/lib/format';

export const metadata: Metadata = { title: 'Dashboard' };

const primaryButton =
  'inline-flex items-center gap-1.5 rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground';

export default async function DashboardPage() {
  const user = await requireUser();
  const notes = listNotes(user.id);

  return (
    <main className='mx-auto w-full max-w-4xl space-y-8 px-4 py-10'>
      <div className='flex flex-wrap items-center justify-between gap-4'>
        <div className='space-y-1'>
          <h1 className='text-3xl font-semibold tracking-tight'>Your notes</h1>
          <p className='text-sm text-neutral-600 dark:text-neutral-400'>
            Signed in as {user.email}
          </p>
        </div>
        <Link href='/notes/new' className={primaryButton}>
          <span aria-hidden='true'>+</span> New Note
        </Link>
      </div>

      {notes.length === 0 ? (
        <section
          aria-labelledby='empty-heading'
          className='rounded-2xl border border-dashed border-neutral-300 p-12 text-center dark:border-neutral-700'
        >
          <h2 id='empty-heading' className='text-lg font-medium'>
            No notes yet
          </h2>
          <p className='mt-1 text-sm text-neutral-600 dark:text-neutral-400'>
            Create your first note to get started.
          </p>
        </section>
      ) : (
        <ul className='grid gap-3 sm:grid-cols-2' aria-label='Notes'>
          {notes.map((note) => (
            <li key={note.id}>
              <NoteCard note={note} />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

function NoteCard({ note }: { note: NoteSummary }) {
  const iso = toIso(note.updatedAt);
  return (
    <Link
      href={`/notes/${note.id}`}
      className='flex h-full flex-col gap-3 rounded-xl border border-neutral-200 p-4 transition-colors hover:border-neutral-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground dark:border-neutral-800 dark:hover:border-neutral-600'
    >
      <h2 className='truncate font-medium'>{note.title}</h2>
      <div className='mt-auto flex items-center justify-between text-xs text-neutral-600 dark:text-neutral-400'>
        <span>
          Updated <time dateTime={iso}>{dateFormat.format(new Date(iso))}</time>
        </span>
        <span
          className={
            note.isPublic
              ? 'rounded-full bg-emerald-100 px-2 py-0.5 font-medium text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
              : 'rounded-full bg-neutral-100 px-2 py-0.5 font-medium text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300'
          }
        >
          {note.isPublic ? 'Public' : 'Private'}
        </span>
      </div>
    </Link>
  );
}
