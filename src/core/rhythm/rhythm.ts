import { InvalidTempoError } from './errors.ts';

/** The tempos the metronome offers (US-402). */
export const MIN_BPM = 30;
export const MAX_BPM = 240;

/** Ids used in code and in content files, from the longest to the shortest. */
export const NOTE_VALUES = ['whole', 'half', 'quarter', 'eighth', 'sixteenth'] as const;

export type NoteValue = (typeof NOTE_VALUES)[number];

/** How much of a beat each value lasts. The quarter note is the beat in every x/4 signature. */
export const NOTE_VALUE_BEATS: Readonly<Record<NoteValue, number>> = {
  whole: 4,
  half: 2,
  quarter: 1,
  eighth: 1 / 2,
  sixteenth: 1 / 4,
};

/** Written as in the score, also in content files. */
export const TIME_SIGNATURES = ['2/4', '3/4', '4/4'] as const;

export type TimeSignature = (typeof TIME_SIGNATURES)[number];

export const BEATS_PER_MEASURE: Readonly<Record<TimeSignature, number>> = {
  '2/4': 2,
  '3/4': 3,
  '4/4': 4,
};

/** Beats are counted from 1, as musicians do. */
export const ACCENTED_BEAT = 1;

/** Metronome clicks per beat: quarter, eighth or sixteenth notes. */
export const SUBDIVISIONS = [1, 2, 4] as const;

export type Subdivision = (typeof SUBDIVISIONS)[number];

export interface Click {
  /** The beat the click belongs to, from 1. */
  readonly beat: number;
  /** "accent" opens the measure, "beat" opens the other beats, "subdivision" falls between. */
  readonly kind: 'accent' | 'beat' | 'subdivision';
}

/** The clicks of one measure, in order and evenly spaced (see clickSeconds). */
export function measureClicks(
  signature: TimeSignature,
  subdivision: Subdivision,
): readonly Click[] {
  const count = BEATS_PER_MEASURE[signature] * subdivision;
  return Array.from({ length: count }, (_, index) => {
    const beat = Math.floor(index / subdivision) + 1;
    if (index % subdivision !== 0) return { beat, kind: 'subdivision' };
    return { beat, kind: beat === ACCENTED_BEAT ? 'accent' : 'beat' };
  });
}

/** How long a note lasts, in seconds. */
export function noteSeconds(value: NoteValue, bpm: number): number {
  return beatSeconds(bpm) * NOTE_VALUE_BEATS[value];
}

/** The time from one metronome click to the next, in seconds. */
export function clickSeconds(subdivision: Subdivision, bpm: number): number {
  return beatSeconds(bpm) / subdivision;
}

function beatSeconds(bpm: number): number {
  if (!Number.isFinite(bpm) || bpm <= 0) {
    throw new InvalidTempoError(`Invalid tempo: ${bpm} BPM`);
  }
  return 60 / bpm;
}

/**
 * The Italian names of tempo, each from its lowest BPM up to the next one (US-308). Books do
 * not agree on the limits; these follow the common scale of the metronome.
 */
export const TEMPO_MARKINGS = [
  { id: 'largo', from: MIN_BPM },
  { id: 'larghetto', from: 60 },
  { id: 'adagio', from: 66 },
  { id: 'andante', from: 76 },
  { id: 'moderato', from: 108 },
  { id: 'allegro', from: 120 },
  { id: 'presto', from: 168 },
  { id: 'prestissimo', from: 200 },
] as const;

export type TempoMarking = (typeof TEMPO_MARKINGS)[number]['id'];

/** The name of a tempo. Below the slowest one it is still Largo. */
export function tempoMarking(bpm: number): TempoMarking {
  beatSeconds(bpm); // rejects a tempo that is not one
  let found: TempoMarking = TEMPO_MARKINGS[0].id;
  for (const { id, from } of TEMPO_MARKINGS) if (bpm >= from) found = id;
  return found;
}
