import { createChord, findInChord, type Chord, type ChordType } from '../chord/index.ts';
import type { Interval } from '../interval/index.ts';
import { pitchAt, type FretPosition, type InstrumentDefinition } from '../instrument/index.ts';
import { noteToString, type Note, type Pitch } from '../pitch/index.ts';

/**
 * A way to play a chord, written by hand (PO's decision): the fret of each string, from
 * string 1 on. null is a string that is not played, 0 an open string.
 */
export interface ChordVoicing {
  readonly id: string;
  readonly chord: { readonly root: Note; readonly type: ChordType };
  /** The instruments it fits: the same tuning and enough strings and frets. */
  readonly instruments: readonly string[];
  readonly frets: readonly (number | null)[];
  /** 1 is the index finger, 4 the little finger; null on open and muted strings. */
  readonly fingers: readonly (number | null)[];
}

export interface VoicingNote {
  readonly position: FretPosition;
  readonly pitch: Pitch;
  /** Spelled as in the chord. */
  readonly note: Note;
  readonly interval: Interval;
  readonly finger: number | null;
}

export class InvalidVoicingError extends Error {
  override readonly name = 'InvalidVoicingError';
}

/** The chord the voicing plays, with the spelling of its formula. */
export function voicingChord(voicing: ChordVoicing): Chord {
  return createChord(voicing.chord.root, voicing.chord.type);
}

/**
 * What sounds on each played string, from the thickest string up. Throws InvalidVoicingError
 * when the voicing does not fit the instrument or plays a note outside the chord.
 */
export function voicingNotes(
  instrument: InstrumentDefinition,
  voicing: ChordVoicing,
): readonly VoicingNote[] {
  const problem = voicingProblem(instrument, voicing);
  if (problem !== undefined) throw new InvalidVoicingError(`${voicing.id}: ${problem}`);
  return played(instrument, voicing).map(({ position, pitch, finger, found }) => ({
    position,
    pitch,
    note: found!.note,
    interval: found!.interval,
    finger,
  }));
}

/** Strings that are not played, from string 1 on. */
export function mutedStrings(voicing: ChordVoicing): readonly number[] {
  return voicing.frets.flatMap((fret, index) => (fret === null ? [index + 1] : []));
}

/**
 * What is wrong with a voicing on an instrument, or undefined. It must have one fret for each
 * string, play only notes of the chord and have the root among them.
 */
export function voicingProblem(
  instrument: InstrumentDefinition,
  voicing: ChordVoicing,
): string | undefined {
  if (!voicing.instruments.includes(instrument.id)) return `not written for "${instrument.id}"`;
  const strings = instrument.strings.length;
  if (voicing.frets.length !== strings || voicing.fingers.length !== strings) {
    return `needs one fret and one finger for each of the ${strings} strings`;
  }
  if (voicing.frets.some((fret) => fret !== null && fret > instrument.frets)) {
    return `goes past fret ${instrument.frets}`;
  }
  const notes = played(instrument, voicing);
  const outside = notes.filter(({ found }) => found === undefined);
  if (outside.length > 0) {
    const names = outside.map(({ pitch }) => noteToString(pitch.note)).join(', ');
    return `plays ${names}, outside the chord`;
  }
  if (!notes.some(({ found }) => found?.interval.number === 1)) return 'does not play the root';
  return undefined;
}

function played(instrument: InstrumentDefinition, voicing: ChordVoicing) {
  const chord = voicingChord(voicing);
  return voicing.frets
    .flatMap((fret, index) => (fret === null ? [] : [{ string: index + 1, fret }]))
    .reverse()
    .map((position) => {
      const pitch = pitchAt(instrument, position);
      const finger = voicing.fingers[position.string - 1] ?? null;
      return { position, pitch, finger, found: findInChord(chord, pitch.note) };
    });
}
