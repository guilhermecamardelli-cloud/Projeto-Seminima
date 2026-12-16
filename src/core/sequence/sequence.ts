import { freeNotesOn, type FreeNotes } from '../fretboard/index.ts';
import type { InstrumentDefinition } from '../instrument/index.ts';
import type { Pitch } from '../pitch/index.ts';
import { NOTE_VALUE_BEATS, noteSeconds, type NoteValue } from '../rhythm/index.ts';

/**
 * One step of a sequence (US-310): the places marked on the neck, sounding together, for the
 * length of its figure (decision 51). With no places it is a rest (decision 52). The places are
 * strings and frets, not sounds, so that a tablature can show them later (US-701).
 */
export interface SequenceStep {
  readonly notes: FreeNotes;
  readonly value: NoteValue;
  /** How the step is played, written on the tablature (US-801). */
  readonly technique?: Technique;
}

/**
 * The techniques a step can carry (US-801): a pick stroke down or up, a hammer-on or pull-off
 * from the step before (legato), a slide from it, a bend of a whole tone, or vibrato.
 */
export const TECHNIQUES = ['down', 'up', 'legato', 'slide', 'bend', 'vibrato'] as const;
export type Technique = (typeof TECHNIQUES)[number];

/** Steps played one after the other, in order. */
export type NoteSequence = readonly SequenceStep[];

/** A step ready for the sound: what sounds, and for how long. Empty pitches are a rest. */
export interface TimedStep {
  readonly pitches: readonly Pitch[];
  readonly seconds: number;
  /** Semitones the note rises to as it sounds, without a new attack: a bend (US-802). */
  readonly bend?: number;
  /** The note before glides to this one, without a new attack: a slide (US-802). */
  readonly slide?: boolean;
}

/** A bend in this app is a whole tone (US-801). */
export const BEND_SEMITONES = 2;

export function isRest(step: SequenceStep): boolean {
  return step.notes.length === 0;
}

/** Puts the step at the end. */
export function addStep(sequence: NoteSequence, step: SequenceStep): NoteSequence {
  return [...sequence, step];
}

/** Puts this step in place of the one at index. */
export function replaceStep(
  sequence: NoteSequence,
  index: number,
  step: SequenceStep,
): NoteSequence {
  checkIndex(sequence, index);
  return sequence.map((current, at) => (at === index ? step : current));
}

/** A copy of the step, right after it. */
export function duplicateStep(sequence: NoteSequence, index: number): NoteSequence {
  checkIndex(sequence, index);
  return [...sequence.slice(0, index + 1), sequence[index]!, ...sequence.slice(index + 1)];
}

export function removeStep(sequence: NoteSequence, index: number): NoteSequence {
  checkIndex(sequence, index);
  return sequence.filter((_, at) => at !== index);
}

/** Moves the step one place earlier (-1) or later (+1). At either end it stays where it is. */
export function moveStep(sequence: NoteSequence, index: number, by: -1 | 1): NoteSequence {
  checkIndex(sequence, index);
  const target = index + by;
  if (target < 0 || target >= sequence.length) return sequence;
  const moved = [...sequence];
  [moved[index], moved[target]] = [moved[target]!, moved[index]!];
  return moved;
}

/** How long the whole sequence lasts, in beats. */
export function sequenceBeats(sequence: NoteSequence): number {
  return sequence.reduce((beats, { value }) => beats + NOTE_VALUE_BEATS[value], 0);
}

/**
 * The sound of each step on this instrument and at this tempo. Places past the end of a
 * shorter neck are left out, as with free notes.
 */
export function timeSteps(
  instrument: InstrumentDefinition,
  sequence: NoteSequence,
  bpm: number,
): readonly TimedStep[] {
  return sequence.map(({ notes, value, technique }) => ({
    pitches: freeNotesOn(instrument, notes).map(({ pitch }) => pitch),
    seconds: noteSeconds(value, bpm),
    ...(technique === 'bend' ? { bend: BEND_SEMITONES } : {}),
    ...(technique === 'slide' ? { slide: true } : {}),
  }));
}

function checkIndex(sequence: NoteSequence, index: number): void {
  if (!Number.isInteger(index) || index < 0 || index >= sequence.length) {
    throw new RangeError(`No step ${index} in a sequence of ${sequence.length}`);
  }
}

/**
 * Whether two sequences have the same steps (US-312): the same figures, in the same order, with
 * the same places marked. The order in which the places of a step were marked does not count.
 */
export function sameSequence(a: NoteSequence, b: NoteSequence): boolean {
  return a.length === b.length && a.every((step, index) => sameStep(step, b[index]!));
}

function sameStep(a: SequenceStep, b: SequenceStep): boolean {
  if (a.value !== b.value || a.notes.length !== b.notes.length) return false;
  return a.notes.every((place) =>
    b.notes.some((other) => other.string === place.string && other.fret === place.fret),
  );
}
