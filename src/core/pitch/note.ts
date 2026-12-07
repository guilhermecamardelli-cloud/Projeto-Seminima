import { InvalidNoteError } from './errors.ts';

export const SEMITONES_PER_OCTAVE = 12;

export type Letter = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B';

/** The letters in octave order: the octave number changes at C. */
export const LETTERS: readonly Letter[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

/** Semitones added to the natural letter: -2 (double flat) to +2 (double sharp). */
export type Accidental = -2 | -1 | 0 | 1 | 2;

/** A note name without octave. The spelling matters: C# and Db are different notes. */
export interface Note {
  readonly letter: Letter;
  readonly accidental: Accidental;
}

export const MAX_ACCIDENTAL = 2;

/** Position within the octave, from 0 (C) to 11 (B), regardless of spelling. */
export type PitchClass = number;

const NATURAL_SEMITONES: Readonly<Record<Letter, number>> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

const ACCIDENTAL_BY_SYMBOL: ReadonlyMap<string, Accidental> = new Map([
  ['bb', -2],
  ['b', -1],
  ['', 0],
  ['#', 1],
  ['##', 2],
]);

const SYMBOL_BY_ACCIDENTAL: Readonly<Record<Accidental, string>> = {
  [-2]: 'bb',
  [-1]: 'b',
  0: '',
  1: '#',
  2: '##',
};

function isLetter(text: string): text is Letter {
  return Object.hasOwn(NATURAL_SEMITONES, text);
}

/** Parses "C", "F#", "Bb", "F##" or "Bbb". Also accepts the ♯ and ♭ signs. */
export function parseNote(text: string): Note {
  const letter = text.slice(0, 1);
  const symbol = text.slice(1).replaceAll('♯', '#').replaceAll('♭', 'b');
  const accidental = ACCIDENTAL_BY_SYMBOL.get(symbol);
  if (!isLetter(letter) || accidental === undefined) {
    throw new InvalidNoteError(`Invalid note: "${text}"`);
  }
  return { letter, accidental };
}

/** Canonical text in letters and ASCII accidentals. Display formatting belongs to core/notation. */
export function noteToString(note: Note): string {
  return note.letter + SYMBOL_BY_ACCIDENTAL[note.accidental];
}

/**
 * Semitones from the C that starts the note's octave. It can fall outside 0-11
 * (Cb is -1, B# is 12), which is what keeps octaves right in pitch conversions.
 */
export function semitonesFromC(note: Note): number {
  return NATURAL_SEMITONES[note.letter] + note.accidental;
}

export function pitchClassOf(note: Note): PitchClass {
  return (semitonesFromC(note) + SEMITONES_PER_OCTAVE) % SEMITONES_PER_OCTAVE;
}

/** True when both notes sound the same, whatever the spelling (C# and Db). */
export function areEnharmonic(a: Note, b: Note): boolean {
  return pitchClassOf(a) === pitchClassOf(b);
}
