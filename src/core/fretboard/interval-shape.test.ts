import { describe, expect, it } from 'vitest';
import type { InstrumentDefinition } from '../instrument/index.ts';
import { parseInterval } from '../interval/index.ts';
import { noteToString, parseNote, parsePitch, pitchToString } from '../pitch/index.ts';
import { intervalShapeNote } from './interval-shape.ts';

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

const C_ON_STRING_5 = { string: 5, fret: 3 };

describe('intervalShapeNote', () => {
  it.each([
    ['m2', { string: 5, fret: 4 }, 'Db3'],
    ['M3', { string: 4, fret: 2 }, 'E3'],
    ['P4', { string: 4, fret: 3 }, 'F3'],
    ['P5', { string: 4, fret: 5 }, 'G3'],
    ['M7', { string: 3, fret: 4 }, 'B3'],
    ['P8', { string: 3, fret: 5 }, 'C4'],
  ])('puts the %s of C under the same hand', (name, position, pitch) => {
    const found = intervalShapeNote(guitar, C_ON_STRING_5, parseInterval(name))!;
    expect(found.position).toEqual(position);
    expect(pitchToString(found.pitch)).toBe(pitch);
  });

  it('crosses the B string with one fret more', () => {
    const fromG = intervalShapeNote(guitar, { string: 3, fret: 0 }, parseInterval('M3'))!;
    expect(fromG.position).toEqual({ string: 2, fret: 0 });
  });

  it('spells from the root that is given', () => {
    const found = intervalShapeNote(
      guitar,
      { string: 5, fret: 1 },
      parseInterval('M3'),
      parseNote('Bb'),
    );
    expect(noteToString(found!.note)).toBe('D');
    expect(
      noteToString(intervalShapeNote(guitar, { string: 5, fret: 1 }, parseInterval('m3'))!.note),
    ).toBe('C#');
  });

  it('gives nothing when the note is out of reach', () => {
    expect(intervalShapeNote(guitar, { string: 1, fret: 3 }, parseInterval('P5'))).toBeUndefined();
  });
});
