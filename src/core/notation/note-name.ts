import { noteToString, type Note } from '../pitch/index.ts';

/** Note shown to the user, in letters and with the ♯ and ♭ signs: "F♯", "B♭". */
export function formatNote(note: Note): string {
  const accidental = noteToString(note).slice(note.letter.length);
  return note.letter + accidental.replaceAll('#', '♯').replaceAll('b', '♭');
}
