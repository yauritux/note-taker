import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { cache } from 'react';
import NoteRenderer from '@/components/note-renderer';
import { dateFormat, toIso } from '@/lib/format';
import { getSharedNote } from '@/lib/notes';

/**
 * Public note or 404 (same response for unknown and unshared slugs); deduped per request.
 * `connection()` keeps this out of prerendering/caching, so unsharing takes effect immediately.
 */
const loadSharedNote = cache(async (slug: string) => {
  await connection();
  const note = slug.length <= 100 ? getSharedNote(slug) : null;
  if (!note) notFound();
  return note;
});

export async function generateMetadata({ params }: PageProps<'/share/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const note = await loadSharedNote(slug);
  return { title: note.title, robots: { index: false, follow: false } };
}

export default async function SharedNotePage({ params }: PageProps<'/share/[slug]'>) {
  const { slug } = await params;
  const note = await loadSharedNote(slug);
  const iso = toIso(note.updatedAt);

  return (
    <main className='mx-auto w-full max-w-3xl space-y-6 px-4 py-10'>
      <p className='text-sm text-neutral-600 dark:text-neutral-400'>
        Shared note · read-only ·{' '}
        <Link
          href='/authenticate'
          className='font-medium text-foreground underline underline-offset-2 hover:no-underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground'
        >
          Write your own notes
        </Link>
      </p>

      <article className='space-y-8'>
        <header className='space-y-3 border-b border-neutral-200 pb-6 dark:border-neutral-800'>
          <h1 className='text-3xl font-semibold tracking-tight text-balance break-words'>
            {note.title}
          </h1>
          <p className='text-sm text-neutral-600 dark:text-neutral-400'>
            Updated <time dateTime={iso}>{dateFormat.format(new Date(iso))}</time>
          </p>
        </header>

        <NoteRenderer content={note.content} />
      </article>
    </main>
  );
}
