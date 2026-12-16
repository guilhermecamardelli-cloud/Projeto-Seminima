import { midiToPitch, pitchToMidi, type AccidentalPreference, type Pitch } from '../pitch/index.ts';
import { InvalidPositionError } from './errors.ts';

export interface InstrumentString {
  /** 1 is the thinnest (highest) string. */
  readonly index: number;
  readonly open: Pitch;
}

/**
 * An instrument is data, not code (ADR-0004): guitar, acoustic guitar, bass and other
 * tunings differ only in these values. The files live in content/instruments.
 */
export interface InstrumentDefinition {
  readonly id: string;
  readonly name: string;
  readonly family: 'fretted';
  /** In index order, from 1. */
  readonly strings: readonly InstrumentString[];
  readonly frets: number;
  /** Frets with an inlay. */
  readonly markers: readonly number[];
}

export interface FretPosition {
  /** String index: 1 is the thinnest. */
  readonly string: number;
  /** 0 is the open string. */
  readonly fret: number;
}

/**
 * The pitch that sounds at a position. A fret has no spelling of its own, so the
 * preference decides between C# and Db; open strings keep the spelling of the tuning.
 */
export function pitchAt(
  instrument: InstrumentDefinition,
  position: FretPosition,
  preference: AccidentalPreference = 'sharps',
): Pitch {
  const string = instrument.strings.find(({ index }) => index === position.string);
  if (string === undefined || !hasFret(instrument, position.fret)) {
    throw new InvalidPositionError(
      `No string ${position.string}, fret ${position.fret} on "${instrument.id}"`,
    );
  }
  return position.fret === 0
    ? string.open
    : midiToPitch(pitchToMidi(string.open) + position.fret, preference);
}

/** Whether two instruments have the same strings, tuned to the same pitches (US-205). */
export function sameTuning(a: InstrumentDefinition, b: InstrumentDefinition): boolean {
  return (
    a.strings.length === b.strings.length &&
    a.strings.every(({ open }, index) => pitchToMidi(open) === pitchToMidi(b.strings[index]!.open))
  );
}

/** The lowest pitch of the instrument, from a fret on. */
export function lowestPitch(instrument: InstrumentDefinition, fret = 0): Pitch {
  const pitches = instrument.strings.map(({ index }) =>
    pitchAt(instrument, { string: index, fret }),
  );
  return pitches.reduce((lowest, pitch) =>
    pitchToMidi(pitch) < pitchToMidi(lowest) ? pitch : lowest,
  );
}

/** Every position that sounds the pitch, whatever its spelling, from string 1 on. */
export function positionsOf(
  instrument: InstrumentDefinition,
  pitch: Pitch,
): readonly FretPosition[] {
  const midi = pitchToMidi(pitch);
  return instrument.strings
    .map(({ index, open }) => ({ string: index, fret: midi - pitchToMidi(open) }))
    .filter(({ fret }) => hasFret(instrument, fret));
}

function hasFret(instrument: InstrumentDefinition, fret: number): boolean {
  return Number.isInteger(fret) && fret >= 0 && fret <= instrument.frets;
}
