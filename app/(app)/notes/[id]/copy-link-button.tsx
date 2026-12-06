'use client';

import { useState } from 'react';

/** Copies the absolute URL for `path` (resolved against the current origin). */
export default function CopyLinkButton({ path }: { path: string }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');

  async function copy() {
    try {
      await navigator.clipboard.writeText(new URL(path, window.location.origin).href);
      setStatus('copied');
    } catch {
      setStatus('failed');
    }
  }

  return (
    <>
      <button
        type='button'
        onClick={copy}
        className='rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-medium transition-colors hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground dark:border-neutral-700 dark:hover:bg-neutral-900'
      >
        Copy link
      </button>
      <span role='status' className='text-sm text-neutral-600 dark:text-neutral-400'>
        {status === 'copied' && 'Copied!'}
        {status === 'failed' && 'Copy failed. Copy the link manually.'}
      </span>
    </>
  );
}
