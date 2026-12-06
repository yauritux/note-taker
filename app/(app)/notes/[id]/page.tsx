import type { Metadata } from 'next';
import Link from 'next/link';
import NoteRenderer from '@/components/note-renderer';
import { dateFormat, toIso } from '@/lib/format';
import CopyLinkButton from './copy-link-button';
import DeleteNoteButton from './delete-note-button';
import { loadNote } from './load-note';

export async function generateMetadata({ params }: PageProps<'/notes/[id]'>): Promise<Metadata> {
  const { id } = await params;
  const note = await loadNote(id);
  return { title: note.title };
}

export default async function NotePage({ params }: PageProps<'/notes/[id]'>) {
  const { id } = await params;
  const note = await loadNote(id);
  const iso = toIso(note.updatedAt);

  return (
    <main className='mx-auto w-full max-w-3xl space-y-6 px-4 py-10'>
      <Link
        href='/dashboard'
        className='inline-flex items-center gap-1 text-sm font-medium text-neutral-600 hover:text-foreground focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground dark:text-neutral-400'
      >
        <span aria-hidden='true'>←</span> Back to notes
      </Link>

      <article className='space-y-8'>
        <header className='space-y-3 border-b border-neutral-200 pb-6 dark:border-neutral-800'>
          <div className='flex flex-wrap items-start justify-between gap-4'>
            <h1 className='text-3xl font-semibold tracking-tight text-balance break-words'>
              {note.title}
            </h1>
            <div className='flex shrink-0 items-center gap-2'>
              <Link
                href={`/notes/${note.id}/edit`}
                className='rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-medium transition-colors hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground dark:border-neutral-700 dark:hover:bg-neutral-900'
              >
                Edit
              </Link>
              <DeleteNoteButton id={note.id} title={note.title} />
            </div>
          </div>
          <div className='flex flex-wrap items-center gap-3 text-sm text-neutral-600 dark:text-neutral-400'>
            <span>
              Updated <time dateTime={iso}>{dateFormat.format(new Date(iso))}</time>
            </span>
            <span
              className={
                note.isPublic
                  ? 'rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                  : 'rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300'
              }
            >
              {note.isPublic ? 'Public' : 'Private'}
            </span>
          </div>
          {note.publicSlug && (
            <div className='flex flex-wrap items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 dark:border-emerald-900 dark:bg-emerald-950/40'>
              <span className='text-sm font-medium'>Public link:</span>
              <a
                href={`/share/${note.publicSlug}`}
                target='_blank'
                rel='noopener'
                className='min-w-0 truncate text-sm text-emerald-800 underline underline-offset-2 hover:no-underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground dark:text-emerald-300'
              >
                /share/{note.publicSlug}
              </a>
              <CopyLinkButton path={`/share/${note.publicSlug}`} />
            </div>
          )}
        </header>

        <NoteRenderer content={note.content} />
      </article>
    </main>
  );
}
