import { describe, expect, it } from 'vitest';
import type { InstrumentDefinition } from '../instrument/index.ts';
import { parsePitch } from '../pitch/index.ts';
import { placeTogether } from './place.ts';

const guitar: InstrumentDefinition = {
  id: 'guitar',
  name: 'Guitarra',
  family: 'fretted',
  strings: ['E4', 'B3', 'G3', 'D3', 'A2', 'E2'].map((open, index) => ({
    index: index + 1,
    open: parsePitch(open),
  })),
  frets: 12,
  markers: [],
};

const place = (...pitches: string[]) => placeTogether(guitar, pitches.map(parsePitch));

describe('placeTogether (US-703)', () => {
  it('puts a single note as near the nut as it goes', () => {
    expect(place('C4')).toEqual([{ string: 2, fret: 1 }]);
    expect(place('E2')).toEqual([{ string: 6, fret: 0 }]);
  });

  it('puts notes that sound together on strings of their own, in the order given', () => {
    // An open E chord: E2 B2 E3 G#3 B3 E4.
    expect(place('E4', 'E2', 'B2', 'E3', 'G#3', 'B3')).toEqual([
      { string: 1, fret: 0 },
      { string: 6, fret: 0 },
      { string: 5, fret: 2 },
      { string: 4, fret: 2 },
      { string: 3, fret: 1 },
      { string: 2, fret: 0 },
    ]);
  });

  it('moves a note up the neck when its nearest string is taken', () => {
    expect(place('B3', 'B3')).toEqual([
      { string: 2, fret: 0 },
      { string: 3, fret: 4 },
    ]);
  });

  it('leaves out a note out of reach or without a string left', () => {
    expect(place('C2')).toEqual([undefined]);
    expect(place('E2', 'E2')).toEqual([{ string: 6, fret: 0 }, undefined]);
    expect(place()).toEqual([]);
  });
});
