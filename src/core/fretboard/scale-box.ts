import { pitchAt, type FretPosition, type InstrumentDefinition } from '../instrument/index.ts';
import { pitchClassOf, pitchToMidi, SEMITONES_PER_OCTAVE, type Note } from '../pitch/index.ts';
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

/** How many boxes a pentatonic has: one starting on each of its notes. */
export const PENTATONIC_BOXES = 5;

/**
 * The five boxes of a pentatonic scale (US-304), from box 1 (the one of firstPentatonicBox) up
 * the neck. Box n starts at the n-th note of the minor pentatonic on the thickest string and
 * takes the notes of the scale in order, two on each string, up to the thinnest: on the
 * guitar's tuning these are the five known shapes. A box that would start below the nut moves
 * up an octave; one that goes past the last fret is left out. Empty for other scales.
 */
export function pentatonicBoxes(
  instrument: InstrumentDefinition,
  scale: Scale,
): readonly ScaleBox[] {
  const minor = [scale, relativeScale(scale)].find((each) => each?.type === 'minor-pentatonic');
  if (minor === undefined) return [];
  const strings = [...instrument.strings].sort((a, b) => b.index - a.index);
  const thickest = strings[0];
  if (thickest === undefined) return [];
  const classes = new Set(minor.notes.map(pitchClassOf));
  const opens = strings.map(({ open }) => pitchToMidi(open));

  return minor.notes.flatMap((start) => {
    for (const octave of [0, SEMITONES_PER_OCTAVE]) {
      let midi = opens[0]! + lowestFretOf(start, thickest.open.note) + octave;
      const positions: FretPosition[] = [];
      strings.forEach(({ index }, at) => {
        for (let taken = 0; taken < 2; taken += 1) {
          positions.push({ string: index, fret: midi - opens[at]! });
          do midi += 1;
          while (!classes.has(midi % SEMITONES_PER_OCTAVE));
        }
      });
      const frets = positions.map(({ fret }) => fret);
      if (Math.min(...frets) < 0) continue;
      if (Math.max(...frets) > instrument.frets) return [];
      const ordered = [...positions].sort((a, b) => a.string - b.string || a.fret - b.fret);
      return [{ firstFret: Math.min(...frets), lastFret: Math.max(...frets), positions: ordered }];
    }
    return [];
  });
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
