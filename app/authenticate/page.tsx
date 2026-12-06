import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/session';
import AuthForm, { type AuthMode } from './auth-form';

type Props = {
  searchParams: Promise<{ mode?: string | string[] }>;
};

async function getMode(searchParams: Props['searchParams']): Promise<AuthMode> {
  const { mode } = await searchParams;
  return mode === 'signup' ? 'signup' : 'signin';
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const mode = await getMode(searchParams);
  return { title: mode === 'signup' ? 'Create account' : 'Sign in' };
}

export default async function AuthenticatePage({ searchParams }: Props) {
  if (await getSession()) redirect('/dashboard');

  const mode = await getMode(searchParams);
  const isSignUp = mode === 'signup';

  return (
    <main className='grid min-h-dvh place-items-center p-4'>
      <section
        aria-labelledby='auth-heading'
        className='w-full max-w-sm space-y-6 rounded-2xl border border-neutral-200 p-8 shadow-sm dark:border-neutral-800'
      >
        <header className='space-y-1'>
          <h1 id='auth-heading' className='text-2xl font-semibold tracking-tight'>
            {isSignUp ? 'Create account' : 'Sign in'}
          </h1>
          <p className='text-sm text-neutral-600 dark:text-neutral-400'>
            {isSignUp
              ? 'Sign up with your email to start taking notes.'
              : 'Welcome back. Sign in to your notes.'}
          </p>
        </header>
        <AuthForm key={mode} mode={mode} />
      </section>
    </main>
  );
}
