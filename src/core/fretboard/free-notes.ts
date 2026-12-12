import { pitchAt, type FretPosition, type InstrumentDefinition } from '../instrument/index.ts';
import type { Pitch } from '../pitch/index.ts';

/**
 * Places marked freely on the neck (US-309), in the order they were marked: one, two or
 * more, on any string, even several on the same one.
 */
export type FreeNotes = readonly FretPosition[];

export interface FreeNote {
  readonly position: FretPosition;
  readonly pitch: Pitch;
}

export function isMarked(notes: FreeNotes, position: FretPosition): boolean {
  return notes.some((note) => isSame(note, position));
}

/** Marks a place, as the last one, or takes its mark away. */
export function toggleNote(notes: FreeNotes, position: FretPosition): FreeNotes {
  return isMarked(notes, position)
    ? notes.filter((note) => !isSame(note, position))
    : [...notes, position];
}

/** What sounds at each mark. Marks past the end of a shorter neck are left out. */
export function freeNotesOn(
  instrument: InstrumentDefinition,
  notes: FreeNotes,
): readonly FreeNote[] {
  return notes
    .filter(
      ({ string, fret }) =>
        fret <= instrument.frets && instrument.strings.some(({ index }) => index === string),
    )
    .map((position) => ({ position, pitch: pitchAt(instrument, position) }));
}

/** A string sounds one note at a time, so a hand cannot play these together. */
export function sharesString(notes: FreeNotes): boolean {
  return new Set(notes.map(({ string }) => string)).size < notes.length;
}

function isSame(a: FretPosition, b: FretPosition): boolean {
  return a.string === b.string && a.fret === b.fret;
}
