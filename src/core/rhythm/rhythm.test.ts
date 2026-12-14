import { describe, expect, it } from 'vitest';
import { InvalidTempoError } from './errors.ts';
import {
  BEATS_PER_MEASURE,
  clickSeconds,
  measureClicks,
  NOTE_VALUE_BEATS,
  noteSeconds,
  SUBDIVISIONS,
  TEMPO_MARKINGS,
  tempoMarking,
  TIME_SIGNATURES,
} from './rhythm.ts';

describe('note values', () => {
  it('are fractions of the beat', () => {
    expect(NOTE_VALUE_BEATS).toEqual({
      whole: 4,
      half: 2,
      quarter: 1,
      eighth: 0.5,
      sixteenth: 0.25,
    });
  });
});

describe('noteSeconds', () => {
  it.each([
    ['whole', 60, 4],
    ['half', 60, 2],
    ['quarter', 60, 1],
    ['eighth', 60, 0.5],
    ['sixteenth', 60, 0.25],
    ['quarter', 120, 0.5],
    ['eighth', 120, 0.25],
    ['quarter', 90, 2 / 3],
    ['quarter', 30, 2],
    ['sixteenth', 240, 0.0625],
  ] as const)('a %s note at %i BPM lasts %f s', (value, bpm, expected) => {
    expect(noteSeconds(value, bpm)).toBeCloseTo(expected, 10);
  });

  it.each([0, -60, NaN, Infinity])('rejects %d BPM', (bpm) => {
    expect(() => noteSeconds('quarter', bpm)).toThrow(InvalidTempoError);
  });
});

describe('measureClicks', () => {
  it.each([
    ['2/4', ['accent', 'beat']],
    ['3/4', ['accent', 'beat', 'beat']],
    ['4/4', ['accent', 'beat', 'beat', 'beat']],
  ] as const)('%s accents only the first beat', (signature, kinds) => {
    const clicks = measureClicks(signature, 1);
    expect(clicks.map(({ kind }) => kind)).toEqual(kinds);
    expect(clicks.map(({ beat }) => beat)).toEqual(kinds.map((_, index) => index + 1));
  });

  it('puts a click between the beats with two per beat', () => {
    expect(measureClicks('2/4', 2)).toEqual([
      { beat: 1, kind: 'accent' },
      { beat: 1, kind: 'subdivision' },
      { beat: 2, kind: 'beat' },
      { beat: 2, kind: 'subdivision' },
    ]);
  });

  it('puts three clicks between the beats with four per beat', () => {
    const clicks = measureClicks('3/4', 4);
    expect(clicks.map(({ beat }) => beat)).toEqual([1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3]);
    const onTheBeat = clicks.flatMap(({ kind }, index) => (kind === 'subdivision' ? [] : [index]));
    expect(onTheBeat).toEqual([0, 4, 8]);
  });
});

describe('clickSeconds', () => {
  it.each([
    [1, 'quarter'],
    [2, 'eighth'],
    [4, 'sixteenth'],
  ] as const)('%i per beat click as fast as %s notes', (subdivision, value) => {
    expect(clickSeconds(subdivision, 90)).toBeCloseTo(noteSeconds(value, 90), 10);
  });

  it.each(TIME_SIGNATURES)('a measure of %s lasts the same with any subdivision', (signature) => {
    for (const subdivision of SUBDIVISIONS) {
      const seconds = measureClicks(signature, subdivision).length * clickSeconds(subdivision, 100);
      expect(seconds).toBeCloseTo(BEATS_PER_MEASURE[signature] * 0.6, 10);
    }
  });

  it('rejects a tempo of zero', () => {
    expect(() => clickSeconds(1, 0)).toThrow(InvalidTempoError);
  });
});

describe('tempoMarking', () => {
  it.each([
    [30, 'largo'],
    [59, 'largo'],
    [60, 'larghetto'],
    [66, 'adagio'],
    [75.9, 'adagio'],
    [76, 'andante'],
    [80, 'andante'],
    [108, 'moderato'],
    [120, 'allegro'],
    [167, 'allegro'],
    [168, 'presto'],
    [200, 'prestissimo'],
    [240, 'prestissimo'],
    [20, 'largo'],
  ] as const)('names %d BPM %s', (bpm, name) => {
    expect(tempoMarking(bpm)).toBe(name);
  });

  it('starts each name at a faster tempo than the one before', () => {
    const froms = TEMPO_MARKINGS.map(({ from }) => from);
    expect(froms).toEqual([...froms].sort((a, b) => a - b));
    expect(new Set(froms).size).toBe(froms.length);
  });

  it.each([0, NaN])('rejects %d BPM', (bpm) => {
    expect(() => tempoMarking(bpm)).toThrow(InvalidTempoError);
  });
});
