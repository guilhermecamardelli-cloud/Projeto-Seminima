import {
  pitchAt,
  positionsOf,
  type FretPosition,
  type InstrumentDefinition,
} from '../instrument/index.ts';
import { intervalSemitones, transposeNote, type Interval } from '../interval/index.ts';
import { pitchAtOrAbove, pitchToMidi, type Note, type Pitch } from '../pitch/index.ts';

/** A note of an interval shape: where it is, what sounds and how far from the root. */
export interface ShapeNote {
  readonly position: FretPosition;
  readonly pitch: Pitch;
  /** Spelled from the root: the Eb of C, not D#. */
  readonly note: Note;
  readonly interval: Interval;
}

/** The second note may be one fret below the root or up to four above: one hand, stretched. */
const REACH_BELOW = 1;
const REACH_ABOVE = 4;

/**
 * Where a note an interval above the root falls under the same hand: on the root's string or
 * a thinner one, as near the root's fret as it can, and then on the thicker string. Undefined when it is out of reach.
 * The root is spelled as given, or as the fret sounds when no spelling is given.
 */
export function intervalShapeNote(
  instrument: InstrumentDefinition,
  root: FretPosition,
  interval: Interval,
  rootNote: Note = pitchAt(instrument, root).note,
): ShapeNote | undefined {
  const low = pitchAtOrAbove(rootNote, pitchToMidi(pitchAt(instrument, root)));
  const note = transposeNote(rootNote, interval);
  const pitch = pitchAtOrAbove(note, pitchToMidi(low) + intervalSemitones(interval));
  const position = positionsOf(instrument, pitch)
    .filter(({ string }) => string <= root.string)
    .filter(({ fret }) => fret >= root.fret - REACH_BELOW && fret <= root.fret + REACH_ABOVE)
    .filter(({ string, fret }) => string !== root.string || fret > root.fret)
    .sort(
      (a, b) => Math.abs(a.fret - root.fret) - Math.abs(b.fret - root.fret) || b.string - a.string,
    )[0];
  return position && { position, pitch, note, interval };
}
