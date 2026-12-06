'use client';

import { useRef } from 'react';
import { useFormStatus } from 'react-dom';
import { deleteNote } from '../actions';

const dangerButton =
  'rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:cursor-not-allowed disabled:opacity-50';

export default function DeleteNoteButton({ id, title }: { id: string; title: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button
        type='button'
        aria-haspopup='dialog'
        onClick={() => dialogRef.current?.showModal()}
        className='rounded-lg border border-red-300 px-3 py-1.5 text-sm font-medium text-red-700 transition-colors hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950'
      >
        Delete
      </button>

      <dialog
        ref={dialogRef}
        closedby='any'
        aria-labelledby='delete-note-heading'
        aria-describedby='delete-note-description'
        className='m-auto w-full max-w-md rounded-2xl border border-neutral-200 bg-background p-6 text-foreground shadow-xl backdrop:bg-black/40 dark:border-neutral-800'
      >
        <form action={deleteNote.bind(null, id)} className='space-y-4'>
          <h2 id='delete-note-heading' className='text-lg font-semibold'>
            Delete this note?
          </h2>
          <p
            id='delete-note-description'
            className='text-sm text-neutral-600 dark:text-neutral-400'
          >
            “<span className='font-medium break-words text-foreground'>{title}</span>” will be
            permanently deleted. This can’t be undone.
          </p>
          <div className='flex justify-end gap-3 pt-2'>
            <button
              type='button'
              autoFocus
              onClick={() => dialogRef.current?.close()}
              className='rounded-lg px-3 py-1.5 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground dark:text-neutral-300 dark:hover:bg-neutral-900'
            >
              Cancel
            </button>
            <ConfirmButton />
          </div>
        </form>
      </dialog>
    </>
  );
}

function ConfirmButton() {
  const { pending } = useFormStatus();
  return (
    <button type='submit' disabled={pending} className={dangerButton}>
      {pending ? 'Deleting…' : 'Delete note'}
    </button>
  );
}
