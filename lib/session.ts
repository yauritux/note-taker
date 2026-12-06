import { cache } from 'react';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';

/** Session lookup, deduplicated per request across layouts/pages (Server Components only). */
export const getSession = cache(async () => auth.api.getSession({ headers: await headers() }));

/** Returns the session user or redirects to /authenticate. Server Actions should call auth.api.getSession directly. */
export async function requireUser() {
  const session = await getSession();
  if (!session) redirect('/authenticate');
  return session.user;
}
