import Link from "next/link";
import { getSession } from "@/lib/session";
import SignOutButton from "./sign-out-button";

export default async function Header() {
  const session = await getSession();

  return (
    <header className="border-b border-neutral-200 dark:border-neutral-800">
      <nav
        aria-label="Main"
        className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4"
      >
        <Link
          href="/dashboard"
          className="text-lg font-semibold tracking-tight focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground"
        >
          NextNotes
        </Link>
        {session && <SignOutButton />}
      </nav>
    </header>
  );
}
