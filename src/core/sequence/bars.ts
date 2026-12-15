import type { FreeNotes } from '../fretboard/index.ts';
import { NOTE_VALUE_BEATS, NOTE_VALUES, type NoteValue } from '../rhythm/index.ts';
import type { NoteSequence, Technique } from './sequence.ts';

/**
 * One figure written in a bar: a step, or a piece of one (US-701). A step that does not fit in
 * what is left of the bar goes on in the next, tied, as the score writes it.
 */
export interface WrittenNote {
  /** The step it belongs to; undefined for the rest that completes the last bar. */
  readonly step: number | undefined;
  /** The places on the neck; none is a rest. */
  readonly notes: FreeNotes;
  readonly value: NoteValue;
  /** The same notes go on from the figure before: they are not played again. */
  readonly tied: boolean;
  /** Only on the first figure of its step (US-801). */
  readonly technique?: Technique;
}

export type Bar = readonly WrittenNote[];

/** Sixteenths, so that the sums stay exact. */
const SIXTEENTHS = Object.fromEntries(
  NOTE_VALUES.map((value) => [value, NOTE_VALUE_BEATS[value] * 4]),
) as Readonly<Record<NoteValue, number>>;

/** From the longest: NOTE_VALUES runs from the whole note down. */
function figures(length: number): NoteValue[] {
  const result: NoteValue[] = [];
  let left = length;
  for (const value of NOTE_VALUES) {
    while (SIXTEENTHS[value] <= left) {
      result.push(value);
      left -= SIXTEENTHS[value];
    }
  }
  return result;
}

/**
 * The sequence written in bars of beatsPerBar quarter notes, to be read (US-701). A step that
 * crosses the barline is split into tied figures, the longest first; a rest is split the
 * same way, with nothing tied. The last bar is completed with rests.
 */
export function sequenceBars(sequence: NoteSequence, beatsPerBar = 4): Bar[] {
  if (!Number.isInteger(beatsPerBar) || beatsPerBar < 1) {
    throw new RangeError(`beatsPerBar must be a whole number from 1: ${beatsPerBar}`);
  }
  const barLength = beatsPerBar * 4;
  const bars: WrittenNote[][] = [];
  let current: WrittenNote[] = [];
  let used = 0;

  function write(note: Omit<WrittenNote, 'value'>, length: number) {
    let first = true;
    for (const value of figures(length)) {
      const { technique, ...rest } = note;
      current.push({
        ...rest,
        ...(first && technique !== undefined ? { technique } : {}),
        value,
        tied: note.tied || (!first && note.notes.length > 0),
      });
      first = false;
    }
    used += length;
    if (used === barLength) {
      bars.push(current);
      current = [];
      used = 0;
    }
  }

  sequence.forEach((step, index) => {
    let left = SIXTEENTHS[step.value];
    let tied = false;
    while (left > 0) {
      const piece = Math.min(left, barLength - used);
      const technique = tied ? undefined : step.technique;
      write({ step: index, notes: step.notes, tied, ...(technique ? { technique } : {}) }, piece);
      left -= piece;
      tied = step.notes.length > 0;
    }
  });
  if (used > 0) write({ step: undefined, notes: [], tied: false }, barLength - used);
  return bars;
}
