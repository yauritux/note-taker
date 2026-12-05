import type { Metadata } from "next";
import { requireUser } from "@/lib/session";
import { createNote } from "../actions";
import NoteForm from "../note-form";

export const metadata: Metadata = { title: "New note" };

export default async function NewNotePage() {
  await requireUser();
  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 px-4 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">New note</h1>
      <NoteForm action={createNote} submitLabel="Save note" cancelHref="/dashboard" />
    </main>
  );
}
