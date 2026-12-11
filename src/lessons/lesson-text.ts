import { CHORD_TYPES, type ChordType } from '../core/chord/index.ts';
import { parseNote, type Note } from '../core/pitch/index.ts';

/**
 * A piece of a line of text. Notes and chords stay as data, so that the ui writes them in the
 * notation the user chose (ADR-0008).
 */
export type Inline =
  | { readonly kind: 'text'; readonly text: string }
  | { readonly kind: 'strong'; readonly children: readonly Inline[] }
  | { readonly kind: 'emphasis'; readonly children: readonly Inline[] }
  | { readonly kind: 'note'; readonly note: Note }
  | { readonly kind: 'chord'; readonly root: Note; readonly type: ChordType };

export type Block =
  | { readonly kind: 'heading'; readonly children: readonly Inline[] }
  | { readonly kind: 'paragraph'; readonly children: readonly Inline[] }
  | { readonly kind: 'list'; readonly ordered: boolean; readonly items: readonly Inline[][] };

/** A lesson text with a mistake: an unknown marker, a bold that never ends. */
export class InvalidLessonTextError extends Error {
  override readonly name = 'InvalidLessonTextError';
}

const HEADING = /^##\s+(.+)$/;
const BULLET = /^[-*]\s+(.+)$/;
const NUMBERED = /^\d+\.\s+(.+)$/;
const MARKER = /^\{(note|chord):([^}]*)\}/;

/**
 * The small part of Markdown that lessons use (decided in US-501): paragraphs, "## " headings,
 * lists with "- " or "1. ", **bold** and *italic*, plus the markers {note:C#} and
 * {chord:A:m7}. Anything else is plain text. No HTML passes through.
 */
export function parseLessonText(markdown: string): readonly Block[] {
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  let list: { ordered: boolean; items: Inline[][] } | undefined;

  const closeParagraph = () => {
    if (paragraph.length > 0) {
      blocks.push({ kind: 'paragraph', children: parseInline(paragraph.join(' ')) });
    }
    paragraph = [];
  };
  const closeList = () => {
    if (list) blocks.push({ kind: 'list', ...list });
    list = undefined;
  };

  for (const raw of markdown.split(/\r?\n/)) {
    const line = raw.trim();
    const heading = HEADING.exec(line);
    const bullet = BULLET.exec(line);
    const numbered = NUMBERED.exec(line);
    const item = bullet ?? numbered;

    if (line === '') {
      closeParagraph();
      closeList();
    } else if (heading) {
      closeParagraph();
      closeList();
      blocks.push({ kind: 'heading', children: parseInline(heading[1]!) });
    } else if (item) {
      closeParagraph();
      const ordered = numbered !== null;
      if (list && list.ordered !== ordered) closeList();
      list ??= { ordered, items: [] };
      list.items.push(parseInline(item[1]!));
    } else {
      closeList();
      paragraph.push(line);
    }
  }
  closeParagraph();
  closeList();
  return blocks;
}

/** One line: text, **bold**, *italic* and markers, in any order and nested. */
export function parseInline(text: string): Inline[] {
  const result: Inline[] = [];
  let plain = '';
  let rest = text;

  const flush = () => {
    if (plain !== '') result.push({ kind: 'text', text: plain });
    plain = '';
  };

  while (rest !== '') {
    const marker = MARKER.exec(rest);
    if (marker) {
      flush();
      result.push(parseMarker(marker[1]!, marker[2]!));
      rest = rest.slice(marker[0].length);
    } else if (rest.startsWith('**') || rest.startsWith('*')) {
      const delimiter = rest.startsWith('**') ? '**' : '*';
      const end = rest.indexOf(delimiter, delimiter.length);
      if (end === -1) throw new InvalidLessonTextError(`"${delimiter}" never closes in: ${text}`);
      flush();
      const children = parseInline(rest.slice(delimiter.length, end));
      result.push({ kind: delimiter === '**' ? 'strong' : 'emphasis', children });
      rest = rest.slice(end + delimiter.length);
    } else if (rest.startsWith('{')) {
      throw new InvalidLessonTextError(`Unknown marker in: ${text}`);
    } else {
      plain += rest[0];
      rest = rest.slice(1);
    }
  }
  flush();
  return result;
}

function parseMarker(kind: string, value: string): Inline {
  try {
    if (kind === 'note') return { kind: 'note', note: parseNote(value) };
    const [root = '', type = ''] = value.split(':');
    if (!(CHORD_TYPES as readonly string[]).includes(type)) {
      throw new InvalidLessonTextError(`Unknown chord type "${type}"`);
    }
    return { kind: 'chord', root: parseNote(root), type: type as ChordType };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new InvalidLessonTextError(`Bad marker {${kind}:${value}}: ${reason}`);
  }
}
