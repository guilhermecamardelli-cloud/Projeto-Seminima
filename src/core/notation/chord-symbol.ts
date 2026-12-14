import type { Chord, ChordType } from '../chord/index.ts';
import { formatNote, type NotationStyle } from './note-name.ts';

/** Suffixes of the chord symbols (docs/08-glossario.md). "7M" is the PO's choice for maj7. */
const CHORD_SUFFIXES: Readonly<Record<ChordType, string>> = {
  major: '',
  minor: 'm',
  diminished: 'dim',
  augmented: 'aug',
  '7': '7',
  maj7: '7M',
  m7: 'm7',
  m7b5: 'm7(♭5)',
  dim7: 'dim7',
};

/** Chord symbol shown to the user: "Am7", "C7M". In solfège only the root changes: "Lám7". */
export function formatChord(chord: Pick<Chord, 'root' | 'type'>, style: NotationStyle): string {
  return formatNote(chord.root, style) + CHORD_SUFFIXES[chord.type];
}
