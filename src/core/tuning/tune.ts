import type { InstrumentDefinition, InstrumentString } from '../instrument/index.ts';
import { midiToPitch, pitchToFrequency, type Pitch } from '../pitch/index.ts';

const A4_MIDI = 69;
const A4_FREQUENCY_HZ = 440;

/** Within this many cents, a string counts as in tune (US-405). */
export const IN_TUNE_CENTS = 5;

export type TuningState = 'low' | 'in-tune' | 'high';

/** How far a frequency is from a pitch, in cents: hundredths of a semitone, negative when below. */
export function centsFrom(frequency: number, pitch: Pitch): number {
  return 1200 * Math.log2(frequency / pitchToFrequency(pitch));
}

export function tuningState(cents: number): TuningState {
  if (cents < -IN_TUNE_CENTS) return 'low';
  if (cents > IN_TUNE_CENTS) return 'high';
  return 'in-tune';
}

/** The equal-tempered pitch nearest to a frequency, and how far it is from it. */
export function nearestPitch(frequency: number): { readonly pitch: Pitch; readonly cents: number } {
  const midi = Math.round(A4_MIDI + 12 * Math.log2(frequency / A4_FREQUENCY_HZ));
  const pitch = midiToPitch(Math.min(127, Math.max(0, midi)));
  return { pitch, cents: centsFrom(frequency, pitch) };
}

export interface StringReading {
  /** The open string nearest to what was heard, in the instrument's tuning. */
  readonly string: InstrumentString;
  readonly cents: number;
  readonly state: TuningState;
}

/**
 * Which open string of the instrument is being tuned, by the nearest one to the frequency, and
 * how far from it. The strings come from the instrument's data (ADR-0004).
 */
export function readString(
  instrument: InstrumentDefinition,
  frequency: number,
): StringReading | undefined {
  let best: StringReading | undefined;
  for (const string of instrument.strings) {
    const cents = centsFrom(frequency, string.open);
    if (best === undefined || Math.abs(cents) < Math.abs(best.cents)) {
      best = { string, cents, state: tuningState(cents) };
    }
  }
  return best;
}

/**
 * The median of the latest frequencies heard: one frame of noise or of the pluck's attack does
 * not move the needle (#119). Undefined when there are none.
 */
export function steadyFrequency(recent: readonly number[]): number | undefined {
  if (recent.length === 0) return undefined;
  const sorted = [...recent].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[middle] : (sorted[middle - 1]! + sorted[middle]!) / 2;
}

/** How many readings in a row must agree before a note counts as played (US-403): ~0.25 s. */
export const STEADY_NOTE_READINGS = 3;

/**
 * The MIDI number of the note being played, once the latest readings all agree on it, or
 * undefined while the sound is still settling (US-403). A pluck starts sharp for a moment.
 */
export function steadyNote(recent: readonly number[]): number | undefined {
  if (recent.length < STEADY_NOTE_READINGS) return undefined;
  const last = recent.slice(-STEADY_NOTE_READINGS).map((frequency) => midiOf(frequency));
  return last.every((midi) => midi === last[0]) ? last[0] : undefined;
}

function midiOf(frequency: number): number {
  return Math.round(69 + 12 * Math.log2(frequency / 440));
}
