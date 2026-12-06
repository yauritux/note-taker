import { Fragment, type ReactNode } from 'react';
import type { JSONContent } from '@tiptap/react';

type Mark = NonNullable<JSONContent['marks']>[number];

/** Read-only rendering of a TipTap JSON doc as plain JSX (no HTML injection). */
export default function NoteRenderer({ content }: { content: JSONContent }) {
  if (!hasText(content)) {
    return (
      <p className='text-sm text-neutral-600 italic dark:text-neutral-400'>This note is empty.</p>
    );
  }
  return <div className='tiptap text-base leading-relaxed'>{renderNode(content, 'root')}</div>;
}

function renderChildren(node: JSONContent): ReactNode {
  return node.content?.map((child, i) => renderNode(child, i));
}

function renderNode(node: JSONContent, key: string | number): ReactNode {
  const children = renderChildren(node);

  switch (node.type) {
    case 'doc':
      return children;
    case 'text':
      return renderText(node, key);
    case 'paragraph':
      return <p key={key}>{children}</p>;
    case 'heading': {
      // The page's <h1> is the note title, so note headings start one level down.
      const level = clampLevel(node.attrs?.level);
      const Tag = (['h2', 'h3', 'h4'] as const)[level - 1];
      return (
        <Tag key={key} data-level={level}>
          {children}
        </Tag>
      );
    }
    case 'bulletList':
      return <ul key={key}>{children}</ul>;
    case 'orderedList': {
      const start = Number(node.attrs?.start);
      return (
        <ol key={key} start={Number.isInteger(start) && start !== 1 ? start : undefined}>
          {children}
        </ol>
      );
    }
    case 'listItem':
      return <li key={key}>{children}</li>;
    case 'blockquote':
      return <blockquote key={key}>{children}</blockquote>;
    case 'codeBlock': {
      const language = typeof node.attrs?.language === 'string' ? node.attrs.language : undefined;
      return (
        <pre key={key}>
          <code data-language={language}>{children}</code>
        </pre>
      );
    }
    case 'horizontalRule':
      return <hr key={key} />;
    case 'hardBreak':
      return <br key={key} />;
    default:
      // Unknown node: keep its content rather than dropping text.
      return children ? <Fragment key={key}>{children}</Fragment> : null;
  }
}

function renderText(node: JSONContent, key: string | number): ReactNode {
  if (!node.text) return null;
  // Innermost mark wraps first; unknown marks (incl. link) render as plain text.
  const wrapped = (node.marks ?? []).reduceRight<ReactNode>(
    (inner, mark) => wrapMark(mark, inner),
    node.text,
  );
  return <Fragment key={key}>{wrapped}</Fragment>;
}

function wrapMark(mark: Mark, inner: ReactNode): ReactNode {
  switch (mark.type) {
    case 'bold':
      return <strong>{inner}</strong>;
    case 'italic':
      return <em>{inner}</em>;
    case 'code':
      return <code>{inner}</code>;
    case 'strike':
      return <s>{inner}</s>;
    case 'underline':
      return <u>{inner}</u>;
    default:
      return inner;
  }
}

function clampLevel(level: unknown): 1 | 2 | 3 {
  const n = Number(level);
  return n === 2 || n === 3 ? n : 1;
}

/** True if the doc contains any text or a non-text leaf (e.g. a horizontal rule). */
function hasText(node: JSONContent): boolean {
  if (node.type === 'text') return Boolean(node.text);
  if (node.type === 'horizontalRule') return true;
  return node.content?.some(hasText) ?? false;
}
