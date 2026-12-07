import { describe, expect, it } from 'vitest';
import { InvalidNoteError, noteToString, parseNote, parsePitch } from '../pitch/index.ts';
import { InvalidIntervalError } from './errors.ts';
import {
  chromaticInterval,
  intervalBetweenNotes,
  intervalBetweenPitches,
  intervalSemitones,
  intervalToString,
  parseInterval,
  parseIntervals,
  transposeNote,
} from './interval.ts';

function betweenNotes(from: string, to: string): string {
  return intervalToString(intervalBetweenNotes(parseNote(from), parseNote(to)));
}

function betweenPitches(a: string, b: string): string {
  return intervalToString(intervalBetweenPitches(parsePitch(a), parsePitch(b)));
}

function transpose(note: string, interval: string): string {
  return noteToString(transposeNote(parseNote(note), parseInterval(interval)));
}

// US-102: every interval within the octave, as the pitch reached from C4.
const INTERVALS_FROM_C4: readonly (readonly [string, string, number])[] = [
  ['P1', 'C4', 0],
  ['A1', 'C#4', 1],
  ['d2', 'Dbb4', 0],
  ['m2', 'Db4', 1],
  ['M2', 'D4', 2],
  ['A2', 'D#4', 3],
  ['d3', 'Ebb4', 2],
  ['m3', 'Eb4', 3],
  ['M3', 'E4', 4],
  ['A3', 'E#4', 5],
  ['d4', 'Fb4', 4],
  ['P4', 'F4', 5],
  ['A4', 'F#4', 6],
  ['d5', 'Gb4', 6],
  ['P5', 'G4', 7],
  ['A5', 'G#4', 8],
  ['d6', 'Abb4', 7],
  ['m6', 'Ab4', 8],
  ['M6', 'A4', 9],
  ['A6', 'A#4', 10],
  ['d7', 'Bbb4', 9],
  ['m7', 'Bb4', 10],
  ['M7', 'B4', 11],
  ['A7', 'B#4', 12],
  ['d8', 'Cb5', 11],
  ['P8', 'C5', 12],
];

describe('intervals within the octave', () => {
  it.each(INTERVALS_FROM_C4)('%s goes from C4 to %s (%i semitones)', (name, pitch, semitones) => {
    expect(betweenPitches('C4', pitch)).toBe(name);
    expect(intervalSemitones(parseInterval(name))).toBe(semitones);
  });
});

describe('intervalBetweenNotes', () => {
  it.each([
    ['C', 'E', 'M3'],
    ['C', 'G', 'P5'],
    ['E', 'Bb', 'd5'],
    ['E', 'A#', 'A4'],
    ['A', 'C', 'm3'],
    ['B', 'C', 'm2'],
    ['G', 'F#', 'M7'],
    ['F#', 'E#', 'M7'],
    ['F', 'B', 'A4'],
    ['B', 'F', 'd5'],
    ['Ab', 'B', 'A2'],
    ['C', 'C', 'P1'],
    ['C', 'C#', 'A1'],
    ['C', 'Cb', 'd8'],
  ])('%s up to %s is %s', (from, to, expected) => {
    expect(betweenNotes(from, to)).toBe(expected);
  });

  it('rejects doubly augmented intervals', () => {
    expect(() => betweenNotes('Cb', 'F#')).toThrow(InvalidIntervalError);
  });
});

describe('intervalBetweenPitches', () => {
  it.each([
    ['E2', 'A2', 'P4'], // neighbouring guitar strings
    ['G3', 'B3', 'M3'],
    ['B3', 'C4', 'm2'],
    ['E2', 'E4', 'P15'],
    ['C4', 'E5', 'M10'],
  ])('%s and %s are a %s apart, in any order', (low, high, expected) => {
    expect(betweenPitches(low, high)).toBe(expected);
    expect(betweenPitches(high, low)).toBe(expected);
  });

  it('ignores the order when only the accidental changes', () => {
    expect(betweenPitches('C#4', 'C4')).toBe('A1');
  });

  it('rejects intervals without a simple quality', () => {
    expect(() => betweenPitches('Cb4', 'F#4')).toThrow(InvalidIntervalError);
  });
});

describe('transposeNote', () => {
  it.each([
    ['C', 'M3', 'E'],
    ['G', 'M7', 'F#'],
    ['F#', 'M7', 'E#'],
    ['G#', 'M7', 'F##'],
    ['F', 'P4', 'Bb'],
    ['B', 'd5', 'F'],
    ['D', 'P8', 'D'],
    ['C', 'M9', 'D'],
  ])('%s plus %s is %s', (note, interval, expected) => {
    expect(transpose(note, interval)).toBe(expected);
  });

  const roots = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'F', 'Bb', 'Eb', 'Ab', 'Db'];
  const intervals = ['P1', 'm2', 'M2', 'm3', 'M3', 'P4', 'A4', 'd5', 'P5', 'm6', 'M6', 'm7', 'M7'];
  it.each(roots)('is the inverse of intervalBetweenNotes from %s', (root) => {
    const measured = intervals.map((interval) => betweenNotes(root, transpose(root, interval)));
    expect(measured).toEqual(intervals);
  });

  it('rejects results beyond a double accidental', () => {
    expect(() => transpose('B##', 'M3')).toThrow(InvalidNoteError);
  });
});

describe('parseInterval', () => {
  it.each(['', '3', 'M', 'X3', 'M0', 'M-3', 'M3.5', 'p5', 'M5', 'm4', 'P3', 'M8', 'd1'])(
    'rejects "%s"',
    (text) => {
      expect(() => parseInterval(text)).toThrow(InvalidIntervalError);
    },
  );

  it('tells major from minor by case', () => {
    expect(parseInterval('M3')).toEqual({ number: 3, quality: 'major' });
    expect(parseInterval('m3')).toEqual({ number: 3, quality: 'minor' });
  });
});

describe('parseIntervals', () => {
  it('reads a formula in order', () => {
    expect(parseIntervals('P1 m3 d5').map(intervalToString)).toEqual(['P1', 'm3', 'd5']);
  });

  it('rejects a formula with an invalid interval', () => {
    expect(() => parseIntervals('P1 M5')).toThrow(InvalidIntervalError);
  });
});

describe('intervalSemitones', () => {
  it.each([0, -2, 2.5, Number.NaN])('rejects the interval number %d', (number) => {
    expect(() => intervalSemitones({ number, quality: 'major' })).toThrow(InvalidIntervalError);
  });
});

describe('chromaticInterval', () => {
  it.each([
    ['C', 'C', 'P1'],
    ['C', 'D#', 'm3'],
    ['C', 'Eb', 'm3'],
    ['C', 'F#', 'd5'],
    ['A', 'C', 'm3'],
    ['A', 'G#', 'M7'],
    ['C#', 'F', 'M3'],
    ['C', 'Cb', 'M7'],
    ['B', 'B#', 'm2'],
  ])('from %s to the sound of %s is %s', (root, note, interval) => {
    expect(intervalToString(chromaticInterval(parseNote(root), parseNote(note)))).toBe(interval);
  });
});
