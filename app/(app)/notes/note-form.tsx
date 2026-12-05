"use client";

import { useActionState, useRef } from "react";
import Link from "next/link";
import type { Editor, JSONContent } from "@tiptap/react";
import NoteEditor from "@/components/note-editor";
import type { NoteFormState } from "./actions";

type NoteFormProps = {
  /** `createNote`, or `updateNote.bind(null, id)`. */
  action: (prev: NoteFormState, formData: FormData) => Promise<NoteFormState>;
  initialTitle?: string;
  initialContent?: JSONContent;
  submitLabel: string;
  cancelHref: string;
};

export default function NoteForm({
  action,
  initialTitle = "",
  initialContent,
  submitLabel,
  cancelHref,
}: NoteFormProps) {
  const editorRef = useRef<Editor | null>(null);

  const [state, formAction, isPending] = useActionState(
    (prev: NoteFormState, formData: FormData) => {
      // Read the editor once on submit instead of syncing state on every keystroke.
      // Before the editor mounts, fall back to the content we were given.
      const content = editorRef.current?.getJSON() ?? initialContent ?? { type: "doc" };
      formData.set("content", JSON.stringify(content));
      return action(prev, formData);
    },
    { error: null, title: initialTitle },
  );

  const invalid = state.error !== null;

  return (
    <form action={formAction} className="space-y-6">
      <div className="space-y-1.5">
        <label htmlFor="note-title" className="block text-sm font-medium">
          Title
        </label>
        <input
          id="note-title"
          name="title"
          type="text"
          maxLength={200}
          placeholder="Untitled"
          autoComplete="off"
          defaultValue={state.title}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? "note-error" : undefined}
          className="block w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2 text-base font-medium outline-none transition-colors focus-visible:border-foreground focus-visible:ring-2 focus-visible:ring-foreground/20 aria-invalid:border-red-500 dark:border-neutral-700 dark:aria-invalid:border-red-400"
        />
      </div>

      <div className="space-y-1.5">
        <span id="note-content-label" className="block text-sm font-medium">
          Content
        </span>
        <NoteEditor ref={editorRef} labelledBy="note-content-label" initialContent={initialContent} />
      </div>

      {state.error && (
        <p id="note-error" role="alert" className="text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      )}

      <div className="flex items-center justify-end gap-3">
        <Link
          href={cancelHref}
          className="rounded-lg px-4 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground dark:text-neutral-300 dark:hover:bg-neutral-900"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
