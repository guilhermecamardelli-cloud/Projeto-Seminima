import { describe, expect, it } from 'vitest';
import type { InstrumentDefinition } from '../core/instrument/index.ts';
import { noteToString, parseNote, parsePitch } from '../core/pitch/index.ts';
import type { ExerciseContext } from './exercise.ts';
import { findNote, placeOfHeard, type FindNoteQuestion } from './find-note.ts';
import { addAnswer, EMPTY_SCORE } from './session.ts';

const guitar: InstrumentDefinition = {
  id: 'guitar',
  name: 'Guitarra',
  family: 'fretted',
  strings: ['E4', 'B3', 'G3', 'D3', 'A2', 'E2'].map((open, index) => ({
    index: index + 1,
    open: parsePitch(open),
  })),
  frets: 22,
  markers: [],
};

/** Always the same answers from chance, one after the other. */
function context(...values: number[]): ExerciseContext {
  let next = 0;
  return { instrument: guitar, random: () => values[next++ % values.length]! };
}

const question = (note: string, string: number, maxFret = 12): FindNoteQuestion => ({
  note: parseNote(note),
  string,
  maxFret,
});

describe('findNote.generate', () => {
  it('asks for a natural note on one of the chosen strings', () => {
    const asked = Array.from({ length: 40 }, (_, step) =>
      findNote.generate({ strings: [6, 5], notes: 'natural' }, context(step / 40)),
    );
    expect(new Set(asked.map(({ string }) => string))).toEqual(new Set([6, 5]));
    expect(new Set(asked.map(({ note }) => noteToString(note)))).toEqual(
      new Set(['C', 'D', 'E', 'F', 'G', 'A', 'B']),
    );
    expect(asked.every(({ maxFret }) => maxFret === 12)).toBe(true);
  });

  it('asks for sharps and flats too, with both spellings, on every string', () => {
    const asked = Array.from({ length: 102 }, (_, step) =>
      findNote.generate({ notes: 'all' }, context(step / 102)),
    );
    const names = new Set(asked.map(({ note }) => noteToString(note)));
    expect(names).toContain('C#');
    expect(names).toContain('Db');
    expect(names.size).toBe(17);
    expect(new Set(asked.map(({ string }) => string)).size).toBe(6);
  });

  it('never asks the same question twice in a row', () => {
    const params = { strings: [3], notes: 'natural' } as const;
    const first = findNote.generate(params, context(0));
    const second = findNote.generate(params, context(0), first);
    expect(second).not.toEqual(first);
  });

  it('asks only for notes that are on the string up to the last fret', () => {
    const asked = Array.from({ length: 50 }, (_, step) =>
      findNote.generate({ strings: [6], notes: 'natural', maxFret: 4 }, context(step / 50)),
    );
    expect(new Set(asked.map(({ note }) => noteToString(note)))).toEqual(new Set(['E', 'F', 'G']));
  });

  it('keeps the frets within the neck', () => {
    const short = { ...context(0), instrument: { ...guitar, frets: 10 } };
    expect(findNote.generate({ notes: 'natural', maxFret: 15 }, short).maxFret).toBe(10);
  });

  it('rejects a string the instrument does not have', () => {
    expect(() => findNote.generate({ strings: [7], notes: 'natural' }, context(0))).toThrow(
      /No string 7/,
    );
  });
});

describe('findNote.check', () => {
  it.each([
    ['A', 3, { string: 3, fret: 2 }, true],
    ['A', 3, { string: 3, fret: 14 }, false], // past fret 12
    ['A', 3, { string: 4, fret: 7 }, false], // the right note on another string
    ['A', 3, { string: 3, fret: 4 }, false],
    ['Bb', 5, { string: 5, fret: 1 }, true], // a fret has no spelling
    ['E', 6, { string: 6, fret: 0 }, true],
    ['E', 6, { string: 6, fret: 12 }, true],
  ])('%s on string %i at %o is %s', (note, string, answer, expected) => {
    expect(findNote.check(question(note, string), answer, context(0)).correct).toBe(expected);
  });

  it('tells which note was touched', () => {
    const { played } = findNote.check(question('A', 3), { string: 3, fret: 4 }, context(0));
    expect(noteToString(played)).toBe('B');
  });
});

describe('placeOfHeard (US-403)', () => {
  const a3 = question('A', 3);
  it('finds the place that sounds the note played, on the string asked about', () => {
    // A3 is MIDI 57, the 2nd fret of the G string (G3, 55).
    expect(placeOfHeard(a3, 57, guitar)).toEqual({ string: 3, fret: 2 });
    // A4 would be fret 14, past fret 12: the same note an octave down.
    expect(placeOfHeard(a3, 69, guitar)).toEqual({ string: 3, fret: 2 });
  });

  it('takes the note in any octave, and a wrong note as the place where it would be', () => {
    expect(findNote.check(a3, placeOfHeard(a3, 45, guitar), context(0)).correct).toBe(true);
    expect(findNote.check(a3, placeOfHeard(a3, 81, guitar), context(0)).correct).toBe(true);
    const wrong = findNote.check(a3, placeOfHeard(a3, 59, guitar), context(0));
    expect(wrong.correct).toBe(false);
    expect(noteToString(wrong.played)).toBe('B');
  });
});

describe('findNote.explain', () => {
  it('gives every place of the note on the string, up to the last fret', () => {
    expect(findNote.explain(question('E', 6), context(0)).positions).toEqual([
      { string: 6, fret: 0 },
      { string: 6, fret: 12 },
    ]);
    expect(findNote.explain(question('C#', 2, 5), context(0)).positions).toEqual([
      { string: 2, fret: 2 },
    ]);
  });
});

describe('the session score', () => {
  it('counts the answers and the right ones', () => {
    const score = [true, false, true].reduce(addAnswer, EMPTY_SCORE);
    expect(score).toEqual({ answered: 3, correct: 2 });
  });
});
