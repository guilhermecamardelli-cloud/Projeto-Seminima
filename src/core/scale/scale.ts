import { parseInterval, parseIntervals, transposeNote, type Interval } from '../interval/index.ts';
import {
  areEnharmonic,
  pitchAtOrAbove,
  pitchToMidi,
  type Note,
  type Pitch,
} from '../pitch/index.ts';

/** Ids used in code and in content files. */
export const SCALE_TYPES = [
  'major',
  'natural-minor',
  'harmonic-minor',
  'melodic-minor',
  'major-pentatonic',
  'minor-pentatonic',
  'blues',
  'whole-tone',
  'diminished-half-whole',
  'diminished-whole-half',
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
  major: parseIntervals('P1 M2 M3 P4 P5 M6 M7'),
  'natural-minor': parseIntervals('P1 M2 m3 P4 P5 m6 m7'),
  'harmonic-minor': parseIntervals('P1 M2 m3 P4 P5 m6 M7'),
  // Ascending form, used in both directions.
  'melodic-minor': parseIntervals('P1 M2 m3 P4 P5 M6 M7'),
  'major-pentatonic': parseIntervals('P1 M2 M3 P5 M6'),
  'minor-pentatonic': parseIntervals('P1 m3 P4 P5 m7'),
  // The blue note is a diminished 5th: A blues has Eb, not D#.
  blues: parseIntervals('P1 m3 P4 d5 P5 m7'),
  // US-504: the symmetric scales. Whole tones only, spelled as over a 7(♭5) chord:
  // C D E Gb Ab Bb. A spelling with A4, A5 and A6 would need triple sharps on some roots.
  'whole-tone': parseIntervals('P1 M2 M3 d5 m6 m7'),
  // Half step then whole step, over the dominant: G Ab Bb B C# D E F.
  'diminished-half-whole': parseIntervals('P1 m2 m3 M3 A4 P5 M6 m7'),
  // Whole step then half step, over the diminished chord: C D Eb F Gb Ab A B.
  'diminished-whole-half': parseIntervals('P1 M2 m3 P4 d5 m6 M6 M7'),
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

export interface ScaleNote {
  /** Spelled as in the scale. */
  readonly note: Note;
  /** From the root. */
  readonly interval: Interval;
}

/**
 * The note of the scale with this sound, or undefined when the scale does not have it.
 * A fret has no spelling, so A# finds the Bb of F major.
 */
export function findInScale(scale: Scale, sound: Note): ScaleNote | undefined {
  const index = scale.notes.findIndex((note) => areEnharmonic(note, sound));
  const note = scale.notes[index];
  const interval = SCALE_FORMULAS[scale.type][index];
  return note && interval && { note, interval };
}

const RELATIVES: Partial<Record<ScaleType, { type: ScaleType; interval: Interval }>> = {
  major: { type: 'natural-minor', interval: parseInterval('M6') },
  'natural-minor': { type: 'major', interval: parseInterval('m3') },
  'major-pentatonic': { type: 'minor-pentatonic', interval: parseInterval('M6') },
  'minor-pentatonic': { type: 'major-pentatonic', interval: parseInterval('m3') },
};

/**
 * The scale with the same notes and another root: A minor for C major, and the other way
 * round. Undefined for the types without a relative here.
 */
export function relativeScale(scale: Scale): Scale | undefined {
  const relative = RELATIVES[scale.type];
  return relative && createScale(transposeNote(scale.root, relative.interval), relative.type);
}

/**
 * The scale as it is played: from the lowest root at or above a pitch, up to the octave and
 * back down with the same notes.
 */
/** Also for a mode or a chord's notes: only the root and the notes are read (US-503). */
export function scaleUpAndDown(
  scale: Pick<Scale, 'root' | 'notes'>,
  lowest: Pitch,
): readonly Pitch[] {
  const up: Pitch[] = [];
  let floor = pitchToMidi(lowest);
  for (const note of [...scale.notes, scale.root]) {
    const pitch = pitchAtOrAbove(note, floor);
    up.push(pitch);
    floor = pitchToMidi(pitch) + 1;
  }
  return [...up, ...up.slice(0, -1).reverse()];
}
