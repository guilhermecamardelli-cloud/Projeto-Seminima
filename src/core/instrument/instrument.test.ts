import { describe, expect, it } from 'vitest';
import { parsePitch, pitchToString } from '../pitch/index.ts';
import { InvalidPositionError } from './errors.ts';
import {
  lowestPitch,
  pitchAt,
  positionsOf,
  sameTuning,
  type InstrumentDefinition,
} from './instrument.ts';

/** Tuning from string 1 (thinnest) to N. */
function fretted(tuning: string, frets: number): InstrumentDefinition {
  const strings = tuning
    .split(' ')
    .map((open, position) => ({ index: position + 1, open: parsePitch(open) }));
  return { id: 'test', name: 'Test', family: 'fretted', strings, frets, markers: [] };
}

const guitar = fretted('E4 B3 G3 D3 A2 E2', 22);
const dropD = fretted('E4 B3 G3 D3 A2 D2', 22);
const bass = fretted('G2 D2 A1 E1', 20);

describe('sameTuning (US-205)', () => {
  it('compares the strings and their pitches, not the frets or the names', () => {
    expect(sameTuning(guitar, fretted('E4 B3 G3 D3 A2 E2', 19))).toBe(true);
    expect(sameTuning(guitar, dropD)).toBe(false);
    expect(sameTuning(guitar, bass)).toBe(false);
    expect(sameTuning(bass, fretted('G2 D2 A1 E1 B0', 24))).toBe(false);
  });
});

describe('pitchAt', () => {
  it.each([
    [6, 0, 'E2'],
    [6, 5, 'A2'],
    [5, 0, 'A2'],
    [2, 1, 'C4'],
    [1, 12, 'E5'],
    [1, 22, 'D6'],
  ])('guitar string %i, fret %i is %s', (string, fret, expected) => {
    expect(pitchToString(pitchAt(guitar, { string, fret }))).toBe(expected);
  });

  it('spells the black keys with the preferred accidental', () => {
    const position = { string: 5, fret: 4 };
    expect(pitchToString(pitchAt(guitar, position))).toBe('C#3');
    expect(pitchToString(pitchAt(guitar, position, 'flats'))).toBe('Db3');
  });

  it('keeps the spelling of the tuning on open strings', () => {
    const halfStepDown = fretted('Eb4 Bb3 Gb3 Db3 Ab2 Eb2', 22);
    expect(pitchToString(pitchAt(halfStepDown, { string: 6, fret: 0 }))).toBe('Eb2');
  });

  it.each([
    [0, 0],
    [7, 0],
    [1, -1],
    [1, 23],
    [1, 1.5],
  ])('rejects string %d, fret %d', (string, fret) => {
    expect(() => pitchAt(guitar, { string, fret })).toThrow(InvalidPositionError);
  });
});

describe('positionsOf', () => {
  it('lists every place where the pitch sounds', () => {
    expect(positionsOf(guitar, parsePitch('A3'))).toEqual([
      { string: 3, fret: 2 },
      { string: 4, fret: 7 },
      { string: 5, fret: 12 },
      { string: 6, fret: 17 },
    ]);
  });

  it('includes open strings and the last fret', () => {
    expect(positionsOf(guitar, parsePitch('E2'))).toEqual([{ string: 6, fret: 0 }]);
    expect(positionsOf(guitar, parsePitch('D6'))).toEqual([{ string: 1, fret: 22 }]);
  });

  it('finds the same positions for enharmonic pitches', () => {
    const positions = positionsOf(guitar, parsePitch('C#4'));
    expect(positions).not.toHaveLength(0);
    expect(positionsOf(guitar, parsePitch('Db4'))).toEqual(positions);
  });

  it.each(['D#2', 'D#6'])('is empty for %s, outside the range', (pitch) => {
    expect(positionsOf(guitar, parsePitch(pitch))).toEqual([]);
  });
});

// US-201: another tuning or number of strings is only different data.
describe.each([
  ['guitar', guitar],
  ['drop D guitar', dropD],
  ['4-string bass', bass],
])('%s', (_name, instrument) => {
  it('maps every position to a pitch and back', () => {
    for (const { index: string } of instrument.strings) {
      for (let fret = 0; fret <= instrument.frets; fret++) {
        const pitch = pitchAt(instrument, { string, fret });
        expect(positionsOf(instrument, pitch)).toContainEqual({ string, fret });
      }
    }
  });
});

describe('lowestPitch', () => {
  it('is the thickest open string, or that string at the given fret', () => {
    expect(pitchToString(lowestPitch(guitar))).toBe('E2');
    expect(pitchToString(lowestPitch(guitar, 5))).toBe('A2');
    expect(pitchToString(lowestPitch(bass))).toBe('E1');
  });

  it('does not depend on the order of the strings', () => {
    expect(pitchToString(lowestPitch(fretted('G4 C4 E4 A4', 15)))).toBe('C4');
  });
});
