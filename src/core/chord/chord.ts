import { parseIntervals, transposeNote, type Interval } from '../interval/index.ts';
import { areEnharmonic, type Note } from '../pitch/index.ts';

/** Ids used in code and in content files: triads first, then seventh chords. */
export const CHORD_TYPES = [
  'major',
  'minor',
  'diminished',
  'augmented',
  '7',
  'maj7',
  'm7',
  'm7b5',
  'dim7',
] as const;

export type ChordType = (typeof CHORD_TYPES)[number];

/** Intervals from the root to each note of the chord, starting with the unison. */
export type ChordFormula = readonly Interval[];

export interface Chord {
  readonly root: Note;
  readonly type: ChordType;
  /** Stacked in thirds from the root (root position). Same order as the formula. */
  readonly notes: readonly Note[];
}

export const CHORD_FORMULAS: Readonly<Record<ChordType, ChordFormula>> = {
  major: parseIntervals('P1 M3 P5'),
  minor: parseIntervals('P1 m3 P5'),
  diminished: parseIntervals('P1 m3 d5'),
  augmented: parseIntervals('P1 M3 A5'),
  '7': parseIntervals('P1 M3 P5 m7'),
  maj7: parseIntervals('P1 M3 P5 M7'),
  m7: parseIntervals('P1 m3 P5 m7'),
  m7b5: parseIntervals('P1 m3 d5 m7'),
  // The vii of harmonic minor (US-105): G#° in A minor has F, a diminished 7th from G#.
  dim7: parseIntervals('P1 m3 d5 d7'),
};

/**
 * Builds the chord with the spelling its formula asks for: B augmented has F##, not G.
 * A few rare roots (B# augmented) would need a triple accidental and throw InvalidNoteError.
 */
export function createChord(root: Note, type: ChordType): Chord {
  const notes = CHORD_FORMULAS[type].map((interval) => transposeNote(root, interval));
  return { root, type, notes };
}

export interface ChordNote {
  /** Spelled as in the chord. */
  readonly note: Note;
  /** From the root. */
  readonly interval: Interval;
}

/**
 * The note of the chord with this sound, or undefined when the chord does not have it.
 * A fret has no spelling, so G# finds the Ab of F minor.
 */
export function findInChord(chord: Chord, sound: Note): ChordNote | undefined {
  const index = chord.notes.findIndex((note) => areEnharmonic(note, sound));
  const note = chord.notes[index];
  const interval = CHORD_FORMULAS[chord.type][index];
  return note && interval && { note, interval };
}
