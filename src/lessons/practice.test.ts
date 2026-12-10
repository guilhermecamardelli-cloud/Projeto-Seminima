import { describe, expect, it } from 'vitest';
import { InvalidContentError } from './errors.ts';
import { loadPracticeExercises, parsePracticeExercise } from './practice.ts';

const PATH = 'content/practice/find-note-strings-6-5.json';

const exercise = {
  id: 'find-note-strings-6-5',
  order: 1,
  title: 'Notas naturais nas cordas 6 e 5',
  type: 'find-note',
  params: { strings: [6, 5], notes: 'natural' },
};

describe('loadPracticeExercises', () => {
  it('loads the exercises in their order', () => {
    const exercises = loadPracticeExercises();
    expect(exercises.map(({ id }) => id)).toEqual([
      'find-note-strings-6-5',
      'find-note-natural',
      'find-note-all',
    ]);
  });
});

describe('parsePracticeExercise', () => {
  it('accepts an exercise with its params', () => {
    expect(parsePracticeExercise(PATH, exercise).params).toEqual({
      strings: [6, 5],
      notes: 'natural',
    });
  });

  it.each([
    ['an unknown type', { type: 'guess-the-song' }, /type/],
    ['an unknown param', { params: { notes: 'natural', frets: 5 } }, /frets/],
    ['unknown notes', { params: { notes: 'sharps' } }, /notes/],
    ['no strings', { params: { strings: [], notes: 'natural' } }, /strings/],
    ['no title', { title: '' }, /title/],
    ['an id different from the file name', { id: 'other' }, /file name must match/],
  ])('rejects %s', (_case, change, message) => {
    const parse = () => parsePracticeExercise(PATH, { ...exercise, ...change });
    expect(parse).toThrow(InvalidContentError);
    expect(parse).toThrow(message);
    expect(parse).toThrow(PATH);
  });
});
