import { InvalidPitchError } from './errors.ts';
import {
  noteToString,
  parseNote,
  pitchClassOf,
  semitonesFromC,
  SEMITONES_PER_OCTAVE,
  type Note,
} from './note.ts';

/** A note in a given octave. Scientific notation: middle C is C4. */
export interface Pitch {
  readonly note: Note;
  /** Follows the letter, not the sound: B#3 sounds like C4. */
  readonly octave: number;
}

/** How to spell the black keys when the source (a MIDI number) has no spelling. */
export type AccidentalPreference = 'sharps' | 'flats';

export const MIN_MIDI = 0;
export const MAX_MIDI = 127;

const A4_MIDI = 69;
const A4_FREQUENCY_HZ = 440;
/** MIDI 0 is C-1, so octave 0 starts at 12. */
const MIDI_OCTAVE_OFFSET = 1;

const SPELLINGS: Readonly<Record<AccidentalPreference, readonly Note[]>> = {
  sharps: ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'].map(parseNote),
  flats: ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'].map(parseNote),
};

/** The 12 notes of the octave, from C, with the black keys spelled as asked. */
export function chromaticNotes(preference: AccidentalPreference = 'sharps'): readonly Note[] {
  return SPELLINGS[preference];
}

/** The 17 usual roots, from C: the naturals and both spellings of each black key. */
export const ROOT_NOTES: readonly Note[] = SPELLINGS.sharps.flatMap((sharp, index) => {
  const flat = SPELLINGS.flats[index] as Note;
  return sharp.accidental === 0 ? [sharp] : [sharp, flat];
});

/**
 * The same sound spelled to go with a root when no scale defines the spelling:
 * flats for a root with a flat, sharps for the others.
 */
export function respellForRoot(note: Note, root: Note): Note {
  return chromaticNotes(root.accidental < 0 ? 'flats' : 'sharps')[pitchClassOf(note)] as Note;
}

const PITCH_PATTERN = /^(\D+?)(-?\d+)$/;

/** Parses "E2", "C#4", "Bb3" or "C-1". */
export function parsePitch(text: string): Pitch {
  const [, noteText, octaveText] = PITCH_PATTERN.exec(text) ?? [];
  if (noteText === undefined || octaveText === undefined) {
    throw new InvalidPitchError(`Invalid pitch: "${text}"`);
  }
  const pitch: Pitch = { note: parsePitchNote(noteText, text), octave: Number(octaveText) };
  pitchToMidi(pitch); // rejects pitches outside the MIDI range
  return pitch;
}

function parsePitchNote(noteText: string, pitchText: string): Note {
  try {
    return parseNote(noteText);
  } catch (cause) {
    throw new InvalidPitchError(`Invalid pitch: "${pitchText}"`, { cause });
  }
}

export function pitchToString(pitch: Pitch): string {
  return `${noteToString(pitch.note)}${pitch.octave}`;
}

export function pitchToMidi(pitch: Pitch): number {
  const midi =
    (pitch.octave + MIDI_OCTAVE_OFFSET) * SEMITONES_PER_OCTAVE + semitonesFromC(pitch.note);
  assertMidi(midi, pitchToString(pitch));
  return midi;
}

export function midiToPitch(midi: number, preference: AccidentalPreference = 'sharps'): Pitch {
  assertMidi(midi, `MIDI ${midi}`);
  const note = SPELLINGS[preference][midi % SEMITONES_PER_OCTAVE] as Note;
  return { note, octave: Math.floor(midi / SEMITONES_PER_OCTAVE) - MIDI_OCTAVE_OFFSET };
}

/** The lowest pitch with this note, in its own spelling, that sounds at or above a MIDI number. */
export function pitchAtOrAbove(note: Note, midi: number): Pitch {
  const octaves = Math.ceil((midi - semitonesFromC(note)) / SEMITONES_PER_OCTAVE);
  const pitch: Pitch = { note, octave: octaves - MIDI_OCTAVE_OFFSET };
  pitchToMidi(pitch); // rejects pitches outside the MIDI range
  return pitch;
}

/** Equal temperament, A4 = 440 Hz. */
export function pitchToFrequency(pitch: Pitch): number {
  return A4_FREQUENCY_HZ * 2 ** ((pitchToMidi(pitch) - A4_MIDI) / SEMITONES_PER_OCTAVE);
}

/** True when both pitches are the same sound: C#4 and Db4, or B#3 and C4. */
export function isSameSound(a: Pitch, b: Pitch): boolean {
  return pitchToMidi(a) === pitchToMidi(b);
}

function assertMidi(midi: number, description: string): void {
  if (!Number.isInteger(midi) || midi < MIN_MIDI || midi > MAX_MIDI) {
    throw new InvalidPitchError(
      `${description} is outside the supported range (MIDI ${MIN_MIDI}-${MAX_MIDI})`,
    );
  }
}
