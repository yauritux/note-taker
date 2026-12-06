'use client';

import { useImperativeHandle, type Ref } from 'react';
import {
  EditorContent,
  useEditor,
  useEditorState,
  type Editor,
  type JSONContent,
} from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';

type NoteEditorProps = {
  /** Receives the editor instance (null until it mounts on the client). */
  ref?: Ref<Editor | null>;
  /** id of the visible label element for the editable region. */
  labelledBy: string;
  initialContent?: JSONContent;
};

export default function NoteEditor({ ref, labelledBy, initialContent }: NoteEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        // Not part of the toolbar spec; keep the schema tight.
        link: false,
        underline: false,
      }),
    ],
    content: initialContent,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-labelledby': labelledBy,
        class: 'tiptap min-h-64 px-4 py-3 text-sm leading-relaxed outline-none',
      },
    },
  });

  useImperativeHandle<Editor | null, Editor | null>(ref, () => editor, [editor]);

  return (
    <div className='overflow-hidden rounded-lg border border-neutral-300 transition-colors focus-within:border-foreground focus-within:ring-2 focus-within:ring-foreground/20 dark:border-neutral-700'>
      {editor ? (
        <Toolbar editor={editor} />
      ) : (
        <div
          aria-hidden='true'
          className='h-11 border-b border-neutral-200 dark:border-neutral-800'
        />
      )}
      <EditorContent editor={editor} />
    </div>
  );
}

type ToolbarItem = {
  label: string;
  text: string;
  isActive?: (e: Editor) => boolean;
  run: (e: Editor) => void;
};

const groups: ToolbarItem[][] = [
  [
    {
      label: 'Bold',
      text: 'B',
      isActive: (e) => e.isActive('bold'),
      run: (e) => e.chain().focus().toggleBold().run(),
    },
    {
      label: 'Italic',
      text: 'I',
      isActive: (e) => e.isActive('italic'),
      run: (e) => e.chain().focus().toggleItalic().run(),
    },
    {
      label: 'Inline code',
      text: '</>',
      isActive: (e) => e.isActive('code'),
      run: (e) => e.chain().focus().toggleCode().run(),
    },
  ],
  [
    ...([1, 2, 3] as const).map<ToolbarItem>((level) => ({
      label: `Heading ${level}`,
      text: `H${level}`,
      isActive: (e) => e.isActive('heading', { level }),
      run: (e) => e.chain().focus().toggleHeading({ level }).run(),
    })),
    {
      label: 'Paragraph',
      text: '¶',
      isActive: (e) => e.isActive('paragraph'),
      run: (e) => e.chain().focus().setParagraph().run(),
    },
  ],
  [
    {
      label: 'Bullet list',
      text: '• List',
      isActive: (e) => e.isActive('bulletList'),
      run: (e) => e.chain().focus().toggleBulletList().run(),
    },
    {
      label: 'Code block',
      text: '{ }',
      isActive: (e) => e.isActive('codeBlock'),
      run: (e) => e.chain().focus().toggleCodeBlock().run(),
    },
    {
      label: 'Horizontal rule',
      text: '―',
      run: (e) => e.chain().focus().setHorizontalRule().run(),
    },
  ],
];

const toggleItems = groups.flat().filter((item) => item.isActive);

function Toolbar({ editor }: { editor: Editor }) {
  // Re-renders only when an active state actually changes.
  const active = useEditorState({
    editor,
    selector: ({ editor: e }): Record<string, boolean> =>
      Object.fromEntries(toggleItems.map((item) => [item.label, item.isActive!(e)])),
  });

  return (
    <div
      role='toolbar'
      aria-label='Formatting'
      className='flex flex-wrap items-center gap-1 border-b border-neutral-200 bg-neutral-50 p-1.5 dark:border-neutral-800 dark:bg-neutral-900'
    >
      {groups.map((group, g) => (
        <div
          key={g}
          className='flex items-center gap-1 not-first:border-l not-first:border-neutral-200 not-first:pl-1 dark:not-first:border-neutral-700'
        >
          {group.map((item) => (
            <button
              key={item.label}
              type='button'
              aria-label={item.label}
              title={item.label}
              aria-pressed={item.isActive ? active[item.label] : undefined}
              // Keep focus in the editor on mouse clicks; otherwise keystrokes typed right
              // after the click land on the button until focus() restores it a frame later.
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => item.run(editor)}
              className='min-w-8 rounded-md px-2 py-1 font-mono text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-200 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-foreground aria-pressed:bg-foreground aria-pressed:text-background dark:text-neutral-300 dark:hover:bg-neutral-800'
            >
              {item.text}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
