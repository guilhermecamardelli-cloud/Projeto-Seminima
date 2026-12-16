import { pitchAt, type FretPosition, type InstrumentDefinition } from '../core/instrument/index.ts';
import {
  areEnharmonic,
  LETTERS,
  pitchToMidi,
  ROOT_NOTES,
  SEMITONES_PER_OCTAVE,
  type Note,
} from '../core/pitch/index.ts';
import { pick, type ExerciseType } from './exercise.ts';

export interface FindNoteParams {
  /** The strings asked about. All of them when missing. */
  readonly strings?: readonly number[] | undefined;
  /** Only the natural notes, or also the sharps and flats, each one with both spellings. */
  readonly notes: 'natural' | 'all';
  /** The answer is between the open string and this fret. 12 when missing. */
  readonly maxFret?: number | undefined;
}

/** "Where is the A on string 3?" */
export interface FindNoteQuestion {
  readonly note: Note;
  readonly string: number;
  readonly maxFret: number;
}

export interface FindNoteResult {
  readonly correct: boolean;
  /** The note at the position the user chose, to tell what it was. */
  readonly played: Note;
}

/** Every place of the note on the string, up to the last fret of the question. */
export interface FindNoteSolution {
  readonly positions: readonly FretPosition[];
}

const DEFAULT_MAX_FRET = 12;
const NATURAL_NOTES: readonly Note[] = LETTERS.map((letter) => ({ letter, accidental: 0 }));

/** Find a note on one string by touching it on the neck (US-601). */
export const findNote: ExerciseType<
  FindNoteParams,
  FindNoteQuestion,
  FretPosition,
  FindNoteResult,
  FindNoteSolution
> = {
  id: 'find-note',

  generate(params, { instrument, random }, previous) {
    const strings = params.strings ?? instrument.strings.map(({ index }) => index);
    const missing = strings.find(
      (string) => !instrument.strings.some(({ index }) => index === string),
    );
    if (missing !== undefined) {
      throw new RangeError(`No string ${missing} on "${instrument.id}"`);
    }
    const maxFret = Math.min(params.maxFret ?? DEFAULT_MAX_FRET, instrument.frets);
    const notes = params.notes === 'natural' ? NATURAL_NOTES : ROOT_NOTES;
    // With few frets, some notes are not on the string at all: those are not asked.
    const questions = strings
      .flatMap((string) => notes.map((note) => ({ note, string, maxFret })))
      .filter((question) => placesOf(instrument, question).length > 0);
    const fresh = questions.filter((question) => !isSameQuestion(question, previous));
    return pick(fresh.length > 0 ? fresh : questions, random);
  },

  check(question, answer, context) {
    const played = pitchAt(context.instrument, answer).note;
    const correct =
      answer.string === question.string &&
      answer.fret <= question.maxFret &&
      areEnharmonic(played, question.note);
    return { correct, played };
  },

  explain(question, { instrument }) {
    return { positions: placesOf(instrument, question) };
  },
};

function placesOf(instrument: InstrumentDefinition, question: FindNoteQuestion): FretPosition[] {
  return Array.from({ length: question.maxFret + 1 }, (_, fret) => ({
    string: question.string,
    fret,
  })).filter((position) => areEnharmonic(pitchAt(instrument, position).note, question.note));
}

function isSameQuestion(a: FindNoteQuestion, b: FindNoteQuestion | undefined): boolean {
  return (
    b !== undefined &&
    a.string === b.string &&
    a.note.letter === b.note.letter &&
    a.note.accidental === b.note.accidental
  );
}

/**
 * The place on the string asked about that sounds the note heard, in any octave (US-403): the
 * user answers by playing, and the answer is checked as a touch on that place would be. The
 * octave played on the instrument decides between two places of the same note, when it can.
 */
export function placeOfHeard(
  question: FindNoteQuestion,
  midi: number,
  instrument: InstrumentDefinition,
): FretPosition {
  const open = pitchToMidi(pitchAt(instrument, { string: question.string, fret: 0 }));
  const exact = midi - open;
  if (exact >= 0 && exact <= question.maxFret) return { string: question.string, fret: exact };
  const fret = ((exact % SEMITONES_PER_OCTAVE) + SEMITONES_PER_OCTAVE) % SEMITONES_PER_OCTAVE;
  return { string: question.string, fret };
}
