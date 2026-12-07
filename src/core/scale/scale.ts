import { parseInterval, transposeNote, type Interval } from '../interval/index.ts';
import type { Note } from '../pitch/index.ts';

/** Ids used in code and in content files. */
export const SCALE_TYPES = [
  'major',
  'natural-minor',
  'harmonic-minor',
  'melodic-minor',
  'major-pentatonic',
  'minor-pentatonic',
  'blues',
] as const;

export type ScaleType = (typeof SCALE_TYPES)[number];

/** Intervals from the root to each note of the scale, starting with the unison. */
export type ScaleFormula = readonly Interval[];

export interface Scale {
  readonly root: Note;
  readonly type: ScaleType;
  /** Ascending from the root, without repeating it at the octave. Same order as the formula. */
  readonly notes: readonly Note[];
}

export const SCALE_FORMULAS: Readonly<Record<ScaleType, ScaleFormula>> = {
  major: parseFormula('P1 M2 M3 P4 P5 M6 M7'),
  'natural-minor': parseFormula('P1 M2 m3 P4 P5 m6 m7'),
  'harmonic-minor': parseFormula('P1 M2 m3 P4 P5 m6 M7'),
  // Ascending form, used in both directions.
  'melodic-minor': parseFormula('P1 M2 m3 P4 P5 M6 M7'),
  'major-pentatonic': parseFormula('P1 M2 M3 P5 M6'),
  'minor-pentatonic': parseFormula('P1 m3 P4 P5 m7'),
  // The blue note is a diminished 5th: A blues has Eb, not D#.
  blues: parseFormula('P1 m3 P4 d5 P5 m7'),
};

/**
 * Builds the scale with the spelling its formula asks for: F# major has E#, not F.
 * Works for every root with up to one accidental; some roots with a double accidental
 * have no valid spelling and throw InvalidNoteError.
 */
export function createScale(root: Note, type: ScaleType): Scale {
  const notes = SCALE_FORMULAS[type].map((interval) => transposeNote(root, interval));
  return { root, type, notes };
}

function parseFormula(text: string): ScaleFormula {
  return text.split(' ').map(parseInterval);
}
