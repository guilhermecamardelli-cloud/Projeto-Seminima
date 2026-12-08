import { pitchAt, type FretPosition, type InstrumentDefinition } from '../instrument/index.ts';
import { pitchClassOf, SEMITONES_PER_OCTAVE, type Note } from '../pitch/index.ts';
import { findInScale, relativeScale, type Scale } from '../scale/index.ts';

/** The notes of a scale under the hand, in one region of the neck. */
export interface ScaleBox {
  readonly firstFret: number;
  readonly lastFret: number;
  /** From string 1 on, and up the neck on each string. */
  readonly positions: readonly FretPosition[];
}

/** One fret for each finger. */
const BOX_FRETS = 4;

/**
 * Box 1 of a pentatonic scale: the window of frets that starts at the minor root on the
 * thickest string, as near the nut as possible. The major pentatonic has the same box as its
 * relative minor, with another root. Undefined for other scales, or when the neck is too short.
 * The shape is the known one, with two notes per string, when the strings are tuned like the
 * guitar's or the bass's.
 */
export function firstPentatonicBox(
  instrument: InstrumentDefinition,
  scale: Scale,
): ScaleBox | undefined {
  const minor = [scale, relativeScale(scale)].find((each) => each?.type === 'minor-pentatonic');
  const thickest = instrument.strings.at(-1);
  if (minor === undefined || thickest === undefined) return undefined;

  const firstFret = lowestFretOf(minor.root, thickest.open.note);
  const lastFret = firstFret + BOX_FRETS - 1;
  if (lastFret > instrument.frets) return undefined;
  return { firstFret, lastFret, positions: scalePositions(instrument, scale, firstFret, lastFret) };
}

/** Where the notes of the scale are, between two frets, both included. */
function scalePositions(
  instrument: InstrumentDefinition,
  scale: Scale,
  firstFret: number,
  lastFret: number,
): readonly FretPosition[] {
  const frets = Array.from({ length: lastFret - firstFret + 1 }, (_, offset) => firstFret + offset);
  return instrument.strings
    .flatMap(({ index }) => frets.map((fret) => ({ string: index, fret })))
    .filter((position) => findInScale(scale, pitchAt(instrument, position).note) !== undefined);
}

function lowestFretOf(note: Note, open: Note): number {
  return (pitchClassOf(note) - pitchClassOf(open) + SEMITONES_PER_OCTAVE) % SEMITONES_PER_OCTAVE;
}
