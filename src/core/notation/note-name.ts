import { noteToString, type Letter, type Note } from '../pitch/index.ts';

/** How notes are shown (ADR-0008): letters (C, D, E) or solfège (Dó, Ré, Mi). */
export type NotationStyle = 'letters' | 'solfege';

export const DEFAULT_NOTATION_STYLE: NotationStyle = 'letters';

const SOLFEGE_NAMES: Readonly<Record<Letter, string>> = {
  C: 'Dó',
  D: 'Ré',
  E: 'Mi',
  F: 'Fá',
  G: 'Sol',
  A: 'Lá',
  B: 'Si',
};

/** Note shown to the user, with the ♯ and ♭ signs: "F♯" or "Fá♯", "B♭" or "Si♭". */
export function formatNote(note: Note, style: NotationStyle): string {
  const name = style === 'solfege' ? SOLFEGE_NAMES[note.letter] : note.letter;
  const accidental = noteToString(note).slice(note.letter.length);
  return name + accidental.replaceAll('#', '♯').replaceAll('b', '♭');
}
