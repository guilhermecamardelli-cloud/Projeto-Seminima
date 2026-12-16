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
      'identify-interval-thirds-fifths',
      'identify-interval-octave',
      'identify-scale-basic',
      'identify-chord-triads',
      'identify-chord-sevenths',
      'metronome-drill-major',
      'metronome-drill-minor-pentatonic',
      'ear-interval-basic',
      'ear-chord-triads',
      'ear-chord-sevenths',
    ]);
  });
});

const identify = (type: string, pool: unknown) => ({
  ...exercise,
  type,
  params: { pool },
});

const drill = {
  ...exercise,
  type: 'metronome-drill',
  params: { root: 'C', scale: 'major', value: 'eighth', startBpm: 60, step: 5 },
};

describe('parsePracticeExercise', () => {
  it('accepts a metronome drill and reads its root', () => {
    expect(parsePracticeExercise(PATH, drill).params).toEqual({
      ...drill.params,
      root: { letter: 'C', accidental: 0 },
    });
  });

  it.each([
    ['a root that is not a note', { root: 'H' }, /"H" is not a note/],
    ['a tempo below the metronome', { startBpm: 20 }, /startBpm/],
    ['a step that does not go up', { step: 0 }, /step/],
    ['frets in the wrong order', { frets: [5, 2] }, /first fret/],
  ])('rejects a metronome drill with %s', (_, change, message) => {
    const data = { ...drill, params: { ...drill.params, ...change } };
    expect(() => parsePracticeExercise(PATH, data)).toThrow(message);
  });

  it.each([
    ['identify-interval', ['m3', 'M3', 'P4', 'P5']],
    ['identify-scale', ['major', 'natural-minor', 'blues', 'minor-pentatonic']],
    ['identify-chord', ['major', 'minor', '7', 'm7b5']],
  ])('accepts %s with a pool', (type, names) => {
    expect(parsePracticeExercise(PATH, identify(type, names)).params).toEqual({ pool: names });
  });

  it.each([
    ['fewer than 4 names', 'identify-chord', ['major', 'minor', '7'], /at least 4/],
    ['a repeated name', 'identify-chord', ['major', 'minor', '7', 'major'], /repeat/],
    ['an unknown chord', 'identify-chord', ['major', 'minor', '7', 'sus4'], /pool/],
    ['an unknown scale', 'identify-scale', ['major', 'minor', 'blues', 'dorian'], /pool/],
    ['an interval past the octave', 'identify-interval', ['m3', 'M3', 'P5', 'M9'], /m2 to P8/],
    ['an interval that is not one', 'identify-interval', ['m3', 'M3', 'P5', 'X3'], /m2 to P8/],
    ['the unison', 'identify-interval', ['m3', 'M3', 'P5', 'P1'], /m2 to P8/],
  ])('rejects a pool with %s', (_case, type, names, message) => {
    const parse = () => parsePracticeExercise(PATH, identify(type, names));
    expect(parse).toThrow(InvalidContentError);
    expect(parse).toThrow(message);
  });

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
