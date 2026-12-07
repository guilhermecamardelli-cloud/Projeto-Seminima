import {
  InvalidNoteError,
  LETTERS,
  MAX_ACCIDENTAL,
  noteToString,
  pitchClassOf,
  pitchToMidi,
  pitchToString,
  semitonesFromC,
  SEMITONES_PER_OCTAVE,
  type Accidental,
  type Letter,
  type Note,
  type Pitch,
} from '../pitch/index.ts';
import { InvalidIntervalError } from './errors.ts';

export type IntervalQuality = 'diminished' | 'minor' | 'major' | 'perfect' | 'augmented';

/**
 * Distance between two notes. The number counts letters and the quality adjusts the
 * semitones, so an augmented 4th and a diminished 5th differ despite sounding the same.
 */
export interface Interval {
  /** 1 (unison), 2, 3... 8 (octave). Above 8 the interval is compound (9th, 10th...). */
  readonly number: number;
  readonly quality: IntervalQuality;
}

const LETTERS_PER_OCTAVE = LETTERS.length;

/** Semitones of the major or perfect interval, from unison to 7th. */
const REFERENCE_SEMITONES: readonly number[] = [0, 2, 4, 5, 7, 9, 11];

/** Letter steps of the unison, 4th and 5th: perfect instead of major or minor. */
const PERFECT_STEPS: ReadonlySet<number> = new Set([0, 3, 4]);

type QualityOffsets = ReadonlyMap<IntervalQuality, number>;

const PERFECT_OFFSETS: QualityOffsets = new Map([
  ['diminished', -1],
  ['perfect', 0],
  ['augmented', 1],
]);

const MAJOR_OFFSETS: QualityOffsets = new Map([
  ['diminished', -2],
  ['minor', -1],
  ['major', 0],
  ['augmented', 1],
]);

const QUALITY_BY_SYMBOL: ReadonlyMap<string, IntervalQuality> = new Map([
  ['d', 'diminished'],
  ['m', 'minor'],
  ['M', 'major'],
  ['P', 'perfect'],
  ['A', 'augmented'],
]);

const SYMBOL_BY_QUALITY: Readonly<Record<IntervalQuality, string>> = {
  diminished: 'd',
  minor: 'm',
  major: 'M',
  perfect: 'P',
  augmented: 'A',
};

const INTERVAL_PATTERN = /^([dmMPA])([1-9]\d*)$/;

/** Parses "M3", "m3", "P5", "A4" or "d5". Case matters: M is major, m is minor. */
export function parseInterval(text: string): Interval {
  const [, symbol = '', number] = INTERVAL_PATTERN.exec(text) ?? [];
  const quality = QUALITY_BY_SYMBOL.get(symbol);
  if (quality === undefined) {
    throw new InvalidIntervalError(`Invalid interval: "${text}"`);
  }
  const interval: Interval = { number: Number(number), quality };
  intervalSemitones(interval); // rejects combinations that do not exist, such as M5
  return interval;
}

/** Parses a formula: intervals separated by a space, such as "P1 M3 P5". */
export function parseIntervals(text: string): readonly Interval[] {
  return text.split(' ').map(parseInterval);
}

/** Canonical short text ("M3"). The name shown to the user comes from core/notation. */
export function intervalToString(interval: Interval): string {
  return `${SYMBOL_BY_QUALITY[interval.quality]}${interval.number}`;
}

export function intervalSemitones(interval: Interval): number {
  const steps = interval.number - 1;
  const offset = offsetsFor(steps).get(interval.quality);
  const isDiminishedUnison = steps === 0 && interval.quality === 'diminished';
  if (!Number.isInteger(steps) || steps < 0 || offset === undefined || isDiminishedUnison) {
    throw new InvalidIntervalError(`Invalid interval: "${intervalToString(interval)}"`);
  }
  return referenceSemitones(steps) + offset;
}

/**
 * Interval going up from one note to the next occurrence of the other, within the octave.
 * Notes have no octave, so C to C is a unison; use intervalBetweenPitches to get the octave.
 */
export function intervalBetweenNotes(from: Note, to: Note): Interval {
  const steps = LETTERS.indexOf(to.letter) - LETTERS.indexOf(from.letter);
  const semitones = semitonesFromC(to) - semitonesFromC(from);
  // Going up from C, the next Cb is a diminished octave: there is no diminished unison.
  const crossesOctave = steps < 0 || (steps === 0 && semitones < 0);
  const interval = crossesOctave
    ? findInterval(steps + LETTERS_PER_OCTAVE, semitones + SEMITONES_PER_OCTAVE)
    : findInterval(steps, semitones);
  return interval ?? failBetween(noteToString(from), noteToString(to));
}

/** Interval between two pitches in any order, including the octave and compound intervals. */
export function intervalBetweenPitches(a: Pitch, b: Pitch): Interval {
  const steps = letterPosition(b) - letterPosition(a);
  const semitones = pitchToMidi(b) - pitchToMidi(a);
  const isDescending = steps < 0 || (steps === 0 && semitones < 0);
  const interval = isDescending ? findInterval(-steps, -semitones) : findInterval(steps, semitones);
  return interval ?? failBetween(pitchToString(a), pitchToString(b));
}

/** The note an interval above, with the right spelling: F# plus M7 is E#, not F. */
export function transposeNote(note: Note, interval: Interval): Note {
  const semitones = intervalSemitones(interval);
  const position = LETTERS.indexOf(note.letter) + interval.number - 1;
  const letter = LETTERS[position % LETTERS_PER_OCTAVE] as Letter;
  const octaves = Math.floor(position / LETTERS_PER_OCTAVE);
  const natural = semitonesFromC({ letter, accidental: 0 }) + octaves * SEMITONES_PER_OCTAVE;
  const accidental = semitonesFromC(note) + semitones - natural;
  if (Math.abs(accidental) > MAX_ACCIDENTAL) {
    throw new InvalidNoteError(
      `${noteToString(note)} plus ${intervalToString(interval)} needs more than a double accidental`,
    );
  }
  return { letter, accidental: accidental as Accidental };
}

/** Interval from a root to each of the 12 sounds of the octave, by semitones. */
const CHROMATIC_INTERVALS = parseIntervals('P1 m2 M2 m3 M3 P4 d5 P5 m6 M6 m7 M7');

/**
 * Interval going up from the root to the sound of the note, whatever its spelling.
 * For when there is no scale or chord to define the spelling: C to D# and C to Eb are
 * both m3. Six semitones are d5, as in the blues scale.
 */
export function chromaticInterval(root: Note, note: Note): Interval {
  const semitones = pitchClassOf(note) - pitchClassOf(root);
  const index = (semitones + SEMITONES_PER_OCTAVE) % SEMITONES_PER_OCTAVE;
  return CHROMATIC_INTERVALS[index] as Interval;
}

function letterPosition(pitch: Pitch): number {
  return pitch.octave * LETTERS_PER_OCTAVE + LETTERS.indexOf(pitch.note.letter);
}

function offsetsFor(steps: number): QualityOffsets {
  return PERFECT_STEPS.has(steps % LETTERS_PER_OCTAVE) ? PERFECT_OFFSETS : MAJOR_OFFSETS;
}

function referenceSemitones(steps: number): number {
  const octaves = Math.floor(steps / LETTERS_PER_OCTAVE);
  const withinOctave = REFERENCE_SEMITONES[steps % LETTERS_PER_OCTAVE] as number;
  return octaves * SEMITONES_PER_OCTAVE + withinOctave;
}

function findInterval(steps: number, semitones: number): Interval | undefined {
  const offset = semitones - referenceSemitones(steps);
  for (const [quality, qualityOffset] of offsetsFor(steps)) {
    if (qualityOffset === offset) {
      return { number: steps + 1, quality };
    }
  }
  return undefined;
}

/** Doubly augmented or diminished intervals (Cb to F#) are not part of the model. */
function failBetween(from: string, to: string): never {
  throw new InvalidIntervalError(`No simple quality for the interval from ${from} to ${to}`);
}
