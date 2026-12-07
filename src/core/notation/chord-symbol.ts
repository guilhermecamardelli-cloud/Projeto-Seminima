import type { Chord, ChordType } from '../chord/index.ts';
import { formatNote } from './note-name.ts';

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
};

/** Chord symbol shown to the user: "C", "Am7", "C7M", "Bm7(♭5)". */
export function formatChord(chord: Pick<Chord, 'root' | 'type'>): string {
  return formatNote(chord.root) + CHORD_SUFFIXES[chord.type];
}
