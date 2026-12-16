import { midiToPitch, pitchToMidi, SEMITONES_PER_OCTAVE, type Pitch } from '../pitch/index.ts';

/**
 * A keyboard is data too (ADR-0004, US-204): a piano or a keyboard differs only in its range,
 * the lowest and the highest key. The files live in content/instruments, with the fretted ones.
 */
export interface KeyboardDefinition {
  readonly id: string;
  readonly name: string;
  readonly family: 'keyboard';
  readonly lowest: Pitch;
  readonly highest: Pitch;
}

/** One key, from the lowest: its MIDI number and whether it is a black key. */
export interface KeyboardKey {
  readonly midi: number;
  readonly black: boolean;
}

/** The black keys within an octave from C: C#, D#, F#, G#, A#. */
const BLACK = new Set([1, 3, 6, 8, 10]);

export function isBlackKey(midi: number): boolean {
  return BLACK.has(((midi % SEMITONES_PER_OCTAVE) + SEMITONES_PER_OCTAVE) % SEMITONES_PER_OCTAVE);
}

/** Every key of a keyboard, from the lowest to the highest. */
export function keyboardKeys(keyboard: KeyboardDefinition): readonly KeyboardKey[] {
  const low = pitchToMidi(keyboard.lowest);
  const high = pitchToMidi(keyboard.highest);
  return Array.from({ length: high - low + 1 }, (_, index) => ({
    midi: low + index,
    black: isBlackKey(low + index),
  }));
}

/** The pitch a key sounds, spelled with sharps; the view respells it for a scale or chord. */
export function keyPitch(midi: number): Pitch {
  return midiToPitch(midi);
}
