'use client';

import { useActionState, type ComponentProps } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth-client';

export type AuthMode = 'signin' | 'signup';

type FormState = { error: string | null; name: string; email: string };

const initialState: FormState = { error: null, name: '', email: '' };

export default function AuthForm({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const isSignUp = mode === 'signup';

  const [state, formAction, isPending] = useActionState(
    async (_prev: FormState, formData: FormData): Promise<FormState> => {
      const name = String(formData.get('name') ?? '').trim();
      const email = String(formData.get('email') ?? '').trim();
      const password = String(formData.get('password') ?? '');

      const { error } = isSignUp
        ? await authClient.signUp.email({ name, email, password })
        : await authClient.signIn.email({ email, password });

      if (error) {
        return { error: error.message ?? 'Something went wrong. Please try again.', name, email };
      }

      router.push('/dashboard');
      router.refresh();
      return initialState;
    },
    initialState,
  );

  const invalid = state.error !== null;

  return (
    <>
      <form action={formAction} className='space-y-4'>
        {isSignUp && (
          <Field
            label='Name'
            name='name'
            type='text'
            autoComplete='name'
            required
            defaultValue={state.name}
            invalid={invalid}
          />
        )}
        <Field
          label='Email'
          name='email'
          type='email'
          autoComplete='email'
          required
          defaultValue={state.email}
          invalid={invalid}
        />
        <Field
          label='Password'
          name='password'
          type='password'
          autoComplete={isSignUp ? 'new-password' : 'current-password'}
          required
          minLength={8}
          maxLength={128}
          hint={isSignUp ? 'At least 8 characters.' : undefined}
          invalid={invalid}
        />

        {state.error && (
          <p id='auth-error' role='alert' className='text-sm text-red-600 dark:text-red-400'>
            {state.error}
          </p>
        )}

        <button
          type='submit'
          disabled={isPending}
          className='w-full rounded-lg bg-foreground px-4 py-2.5 text-sm font-medium text-background transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground disabled:cursor-not-allowed disabled:opacity-50'
        >
          {isPending
            ? isSignUp
              ? 'Creating account…'
              : 'Signing in…'
            : isSignUp
              ? 'Create account'
              : 'Sign in'}
        </button>
      </form>

      <p className='text-center text-sm text-neutral-600 dark:text-neutral-400'>
        {isSignUp ? 'Already have an account? ' : "Don't have an account? "}
        <Link
          href={isSignUp ? '/authenticate?mode=signin' : '/authenticate?mode=signup'}
          replace
          className='font-medium text-foreground underline underline-offset-4 hover:no-underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground'
        >
          {isSignUp ? 'Sign in' : 'Sign up'}
        </Link>
      </p>
    </>
  );
}

type FieldProps = ComponentProps<'input'> & {
  label: string;
  name: string;
  hint?: string;
  invalid?: boolean;
};

function Field({ label, name, hint, invalid = false, ...inputProps }: FieldProps) {
  const id = `auth-${name}`;
  const hintId = hint ? `${id}-hint` : undefined;
  const describedBy = [hintId, invalid && 'auth-error'].filter(Boolean).join(' ') || undefined;

  return (
    <div className='space-y-1.5'>
      <label htmlFor={id} className='block text-sm font-medium'>
        {label}
      </label>
      <input
        id={id}
        name={name}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className='block w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2 text-sm outline-none transition-colors focus-visible:border-foreground focus-visible:ring-2 focus-visible:ring-foreground/20 aria-invalid:border-red-500 dark:border-neutral-700 dark:aria-invalid:border-red-400'
        {...inputProps}
      />
      {hint && (
        <small id={hintId} className='block text-xs text-neutral-500'>
          {hint}
        </small>
      )}
    </div>
  );
}
