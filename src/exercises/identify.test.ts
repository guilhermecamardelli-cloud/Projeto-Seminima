import { describe, expect, it } from 'vitest';
import { pitchAt, type InstrumentDefinition } from '../core/instrument/index.ts';
import { intervalToString } from '../core/interval/index.ts';
import {
  areEnharmonic,
  noteToString,
  parseNote,
  parsePitch,
  pitchToMidi,
  pitchToString,
} from '../core/pitch/index.ts';
import type { ExerciseContext } from './exercise.ts';
import {
  identifyChord,
  identifyInterval,
  identifyScale,
  OPTION_COUNT,
  type IdentifyExercise,
  type IdentifyQuestion,
} from './identify.ts';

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

/** A simple generator with a seed, so that each run sees the same "random" questions. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

const context = (seed = 1): ExerciseContext => ({ instrument: guitar, random: seeded(seed) });

const INTERVALS = ['m2', 'M2', 'm3', 'M3', 'P4', 'd5', 'P5', 'm6', 'M6', 'm7', 'M7', 'P8'];
const SCALES = ['major', 'natural-minor', 'major-pentatonic', 'minor-pentatonic', 'blues'] as const;
const CHORDS = ['major', 'minor', 'diminished', 'augmented', '7', 'maj7', 'm7', 'm7b5'] as const;

/** Many questions in a row, each one knowing the previous. */
function questions<Id extends string>(
  exercise: IdentifyExercise<Id>,
  pool: readonly Id[],
  roots: 'natural' | 'all' = 'natural',
  count = 200,
): IdentifyQuestion<Id>[] {
  const ctx = context(7);
  const result: IdentifyQuestion<Id>[] = [];
  for (let step = 0; step < count; step += 1) {
    result.push(exercise.generate({ pool, roots }, ctx, result.at(-1)));
  }
  return result;
}

describe.each([
  ['identifyInterval', identifyInterval, INTERVALS],
  ['identifyScale', identifyScale as IdentifyExercise<string>, [...SCALES]],
  ['identifyChord', identifyChord as IdentifyExercise<string>, [...CHORDS]],
])('%s', (_name, exercise, pool) => {
  const asked = questions(exercise, pool, 'all');

  it('offers four different options, the answer among them, all from the pool', () => {
    for (const question of asked) {
      expect(question.options).toHaveLength(OPTION_COUNT);
      expect(new Set(question.options).size).toBe(OPTION_COUNT);
      expect(question.options).toContain(question.answer);
      expect(question.options.every((option) => pool.includes(option))).toBe(true);
    }
  });

  it('asks about every name of the pool, and the answer is not always in the same place', () => {
    expect(new Set(asked.map(({ answer }) => answer))).toEqual(new Set(pool));
    expect(new Set(asked.map((q) => q.options.indexOf(q.answer))).size).toBe(OPTION_COUNT);
  });

  it('never asks the same thing twice in a row', () => {
    asked.slice(1).forEach((question, index) => {
      const previous = asked[index]!;
      const same =
        question.answer === previous.answer && areEnharmonic(question.root, previous.root);
      expect(same).toBe(false);
    });
  });

  it('shows real notes of the answer on the neck, the root among them, within 12 frets', () => {
    for (const question of asked) {
      const roots = question.shown.filter(({ interval }) => intervalToString(interval) === 'P1');
      expect(roots.length).toBeGreaterThan(0);
      expect(roots.every(({ note }) => areEnharmonic(note, question.root))).toBe(true);
      for (const { position, note } of question.shown) {
        expect(areEnharmonic(pitchAt(guitar, position).note, note)).toBe(true);
      }
      expect(Math.min(...question.shown.map(({ position }) => position.fret))).toBeLessThanOrEqual(
        12,
      );
    }
  });

  it('plays the sound from low to high, starting on the root', () => {
    for (const question of asked) {
      const midis = question.sound.map(pitchToMidi);
      expect(midis).toEqual([...midis].sort((a, b) => a - b));
      expect(areEnharmonic(question.sound[0]!.note, question.root)).toBe(true);
    }
  });

  it('is right only with the answer', () => {
    const question = asked[0]!;
    const wrong = question.options.find((option) => option !== question.answer)!;
    expect(exercise.check(question, question.answer, context()).correct).toBe(true);
    expect(exercise.check(question, wrong, context()).correct).toBe(false);
  });

  it('rejects a pool with fewer than four different names, or an unknown one', () => {
    const few = [pool[0]!, pool[1]!, pool[2]!, pool[0]!];
    expect(() => exercise.generate({ pool: few }, context())).toThrow(/4 different names/);
    expect(() => exercise.generate({ pool: [...pool, 'banjo'] }, context())).toThrow(/banjo/);
  });
});

describe('identifyInterval', () => {
  it('puts the second note within reach, on the same string or a thinner one', () => {
    for (const question of questions(identifyInterval, INTERVALS)) {
      const [low, high] = question.shown;
      expect(question.shown).toHaveLength(2);
      expect(high!.position.string).toBeLessThanOrEqual(low!.position.string);
      expect(Math.abs(high!.position.fret - low!.position.fret)).toBeLessThanOrEqual(4);
      const [first, second] = question.sound;
      expect(pitchToMidi(second!) - pitchToMidi(first!)).toBeGreaterThan(0);
      expect(question.play).toBe('melodic');
    }
  });

  it('explains with both notes, spelled from the root', () => {
    const question = {
      ...questions(identifyInterval, INTERVALS)[0]!,
      answer: 'm3',
      root: parseNote('A'),
    };
    const solution = identifyInterval.explain(question, context());
    expect(solution.notes.map(noteToString)).toEqual(['A', 'C']);
    expect(solution.intervals.map(intervalToString)).toEqual(['P1', 'm3']);
  });

  it('says so when no question fits on the instrument', () => {
    const oneString = { ...guitar, strings: guitar.strings.slice(0, 1) };
    const ctx = { instrument: oneString, random: seeded(1) };
    expect(() => identifyInterval.generate({ pool: INTERVALS }, ctx)).toThrow(/fits/);
  });
});

describe('identifyScale', () => {
  it('shows only roots on natural notes by default', () => {
    for (const { root } of questions(identifyScale, [...SCALES])) {
      expect(root.accidental).toBe(0);
    }
  });

  it('starts on one of the two thickest strings and plays up to the octave', () => {
    for (const question of questions(identifyScale, [...SCALES], 'natural', 50)) {
      const roots = question.shown.filter(({ interval }) => intervalToString(interval) === 'P1');
      expect(roots.some(({ position }) => position.string >= 5)).toBe(true);
      const [first] = question.sound;
      const last = question.sound.at(-1)!;
      expect(pitchToMidi(last) - pitchToMidi(first!)).toBe(12);
    }
  });

  it('explains with the notes and degrees of the scale', () => {
    const question = {
      ...questions(identifyScale, [...SCALES])[0]!,
      answer: 'major' as const,
      root: parseNote('F'),
    };
    expect(identifyScale.explain(question, context()).notes.map(noteToString)).toEqual([
      'F',
      'G',
      'A',
      'Bb',
      'C',
      'D',
      'E',
    ]);
  });
});

describe('identifyChord', () => {
  it('sounds all at once, the notes of the chord from the root', () => {
    const question = questions(identifyChord, [...CHORDS])[0]!;
    expect(question.play).toBe('harmonic');
    const solution = identifyChord.explain(question, context());
    expect(question.sound.map(({ note }) => noteToString(note))).toEqual(
      solution.notes.map(noteToString),
    );
  });

  it('spells the notes as the chord asks for', () => {
    const question = {
      ...questions(identifyChord, [...CHORDS])[0]!,
      answer: 'm7b5' as const,
      root: parseNote('B'),
    };
    expect(identifyChord.explain(question, context()).notes.map(noteToString)).toEqual([
      'B',
      'D',
      'F',
      'A',
    ]);
    expect(pitchToString(question.sound[0]!)).toMatch(/\d/);
  });
});
