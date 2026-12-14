import { intervalBetweenNotes, transposeNote, type Interval } from '../interval/index.ts';
import type { Note } from '../pitch/index.ts';
import { SCALE_FORMULAS } from './scale.ts';

/** The seven modes of the major scale, in the order of its degrees (US-105). */
export const MODES = [
  'ionian',
  'dorian',
  'phrygian',
  'lydian',
  'mixolydian',
  'aeolian',
  'locrian',
] as const;

export type ModeName = (typeof MODES)[number];

export interface Mode {
  readonly root: Note;
  readonly mode: ModeName;
  /** Ascending from the root, without repeating it at the octave. */
  readonly notes: readonly Note[];
  /** The tonic of the major scale it comes from: C for D dorian. */
  readonly parent: Note;
}

const C: Note = { letter: 'C', accidental: 0 };
const C_MAJOR = SCALE_FORMULAS.major.map((interval) => transposeNote(C, interval));

/** Each mode is the major scale started on one of its degrees. */
export const MODE_FORMULAS: Readonly<Record<ModeName, readonly Interval[]>> = Object.fromEntries(
  MODES.map((mode, degree) => {
    const start = C_MAJOR[degree]!;
    const rotated = [...C_MAJOR.slice(degree), ...C_MAJOR.slice(0, degree)];
    return [mode, rotated.map((note) => intervalBetweenNotes(start, note))];
  }),
) as unknown as Record<ModeName, readonly Interval[]>;

/** From the root of each mode up to the tonic of its major scale: a major 2nd down is a m7 up. */
const TO_PARENT: Readonly<Record<ModeName, Interval>> = Object.fromEntries(
  MODES.map((mode, degree) => [mode, intervalBetweenNotes(C_MAJOR[degree]!, C)]),
) as unknown as Record<ModeName, Interval>;

/**
 * The mode on a root, spelled from its parent major scale: D dorian has the notes of C major,
 * and F# phrygian those of D major.
 */
export function createMode(root: Note, mode: ModeName): Mode {
  const notes = MODE_FORMULAS[mode].map((interval) => transposeNote(root, interval));
  return { root, mode, notes, parent: transposeNote(root, TO_PARENT[mode]) };
}
