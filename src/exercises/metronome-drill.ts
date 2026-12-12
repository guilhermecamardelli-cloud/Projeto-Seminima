import { noteToString, type Note } from '../core/pitch/index.ts';
import {
  BEATS_PER_MEASURE,
  MAX_BPM,
  NOTE_VALUE_BEATS,
  type NoteValue,
  type TimeSignature,
} from '../core/rhythm/index.ts';
import { createScale, type ScaleType } from '../core/scale/index.ts';

export interface MetronomeDrillParams {
  readonly root: Note;
  readonly scale: ScaleType;
  /** How long each note of the scale lasts: two eighths fit in one click. */
  readonly value: NoteValue;
  readonly startBpm: number;
  /** How much faster the next round is after a good one. */
  readonly step: number;
  /** Where to play it: between these frets, both included. The whole neck when missing. */
  readonly frets?: readonly [number, number] | undefined;
}

/** One try: a count, then the scale once up and down (decision 46). */
export interface DrillRound {
  readonly bpm: number;
  readonly timeSignature: TimeSignature;
  readonly countInMeasures: number;
  /** Whole measures, enough for every note of the scale. */
  readonly measures: number;
}

const TIME_SIGNATURE: TimeSignature = '4/4';

/**
 * A scale with a metronome that gets faster (US-603). It is not an ExerciseType: there is no
 * question and no answer to check, as the app does not listen to the instrument. The user
 * says how each round went. The sound is up to the ui.
 */
export const metronomeDrill = {
  id: 'metronome-drill',

  firstRound: (params: MetronomeDrillParams): DrillRound => roundAt(params, params.startBpm),

  /** A faster one after a good round. Undefined when the drill is over. */
  nextRound(
    params: MetronomeDrillParams,
    round: DrillRound,
    managed: boolean,
  ): DrillRound | undefined {
    if (!managed || round.bpm >= MAX_BPM) return undefined;
    return roundAt(params, Math.min(MAX_BPM, round.bpm + params.step));
  },

  /** Names the record, like "C-major-eighth": the same drill in two places shares it. */
  recordKey: ({ root, scale, value }: MetronomeDrillParams): string =>
    `${noteToString(root)}-${scale}-${value}`,
};

function roundAt({ root, scale, value }: MetronomeDrillParams, bpm: number): DrillRound {
  const { length } = createScale(root, scale).notes;
  // Up to the octave, and back without repeating it.
  const notes = length + 1 + length;
  const beats = notes * NOTE_VALUE_BEATS[value];
  return {
    bpm,
    timeSignature: TIME_SIGNATURE,
    countInMeasures: 1,
    measures: Math.ceil(beats / BEATS_PER_MEASURE[TIME_SIGNATURE]),
  };
}
