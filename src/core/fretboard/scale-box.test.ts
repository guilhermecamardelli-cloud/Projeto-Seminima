import { describe, expect, it } from 'vitest';
import { pitchAt, type InstrumentDefinition } from '../instrument/index.ts';
import { areEnharmonic, parseNote, parsePitch, ROOT_NOTES } from '../pitch/index.ts';
import { createScale, findInScale, SCALE_TYPES, type ScaleType } from '../scale/index.ts';
import { firstPentatonicBox, pentatonicBoxes, type ScaleBox } from './scale-box.ts';

/** Tuning from string 1 (thinnest) to N. */
function fretted(tuning: string, frets: number): InstrumentDefinition {
  const strings = tuning
    .split(' ')
    .map((open, position) => ({ index: position + 1, open: parsePitch(open) }));
  return { id: 'test', name: 'Test', family: 'fretted', strings, frets, markers: [] };
}

const guitar = fretted('E4 B3 G3 D3 A2 E2', 22);
const nylon = fretted('E4 B3 G3 D3 A2 E2', 19);
const bass = fretted('G2 D2 A1 E1', 20);

function boxOf(root: string, type: ScaleType, instrument = guitar): ScaleBox {
  const box = firstPentatonicBox(instrument, createScale(parseNote(root), type));
  if (box === undefined) throw new Error('Expected a box');
  return box;
}

/** Frets on each string, from string 1 on: "5-8 5-8 5-7 5-7 5-7 5-8". */
function shapeOf(box: ScaleBox, instrument = guitar): string {
  return instrument.strings
    .map(({ index }) =>
      box.positions
        .filter(({ string }) => string === index)
        .map(({ fret }) => fret)
        .join('-'),
    )
    .join(' ');
}

describe('firstPentatonicBox', () => {
  it.each([
    ['A', '5-8 5-8 5-7 5-7 5-7 5-8'],
    ['G', '3-6 3-6 3-5 3-5 3-5 3-6'],
    // Near the nut, with open strings.
    ['E', '0-3 0-3 0-2 0-2 0-2 0-3'],
    ['F', '1-4 1-4 1-3 1-3 1-3 1-4'],
    // Goes past the 12th fret.
    ['Eb', '11-14 11-14 11-13 11-13 11-13 11-14'],
  ])('%s minor pentatonic is %s', (root, shape) => {
    expect(shapeOf(boxOf(root, 'minor-pentatonic'))).toBe(shape);
  });

  it('tells the frets it covers', () => {
    expect(boxOf('A', 'minor-pentatonic')).toMatchObject({ firstFret: 5, lastFret: 8 });
  });

  it.each([
    ['C', 'A'],
    ['G', 'E'],
    ['Gb', 'Eb'],
    ['Ab', 'F'],
  ])('%s major pentatonic has the same box as %s minor', (major, minor) => {
    expect(boxOf(major, 'major-pentatonic')).toEqual(boxOf(minor, 'minor-pentatonic'));
  });

  it.each(['minor-pentatonic', 'major-pentatonic'] as const)(
    'has two notes of the scale per string for every root (%s)',
    (type) => {
      for (const root of ROOT_NOTES) {
        const scale = createScale(root, type);
        const box = firstPentatonicBox(nylon, scale)!;
        expect(box.lastFret).toBeLessThanOrEqual(nylon.frets);
        for (const { index } of nylon.strings) {
          expect(box.positions.filter(({ string }) => string === index)).toHaveLength(2);
        }
        for (const position of box.positions) {
          expect(findInScale(scale, pitchAt(nylon, position).note)).toBeDefined();
        }
      }
    },
  );

  it('starts at the minor root on the thickest string', () => {
    for (const root of ROOT_NOTES) {
      const { firstFret } = firstPentatonicBox(guitar, createScale(root, 'minor-pentatonic'))!;
      const { note } = pitchAt(guitar, { string: 6, fret: firstFret });
      expect(areEnharmonic(note, root)).toBe(true);
    }
  });

  it('works on the bass, with no code of its own', () => {
    expect(shapeOf(boxOf('A', 'minor-pentatonic', bass), bass)).toBe('5-7 5-7 5-7 5-8');
  });

  it('has no box for the other scales', () => {
    for (const type of SCALE_TYPES.filter((each) => !each.endsWith('pentatonic'))) {
      expect(firstPentatonicBox(guitar, createScale(parseNote('A'), type))).toBeUndefined();
    }
  });

  it('has no box when it does not fit on the neck', () => {
    const scale = createScale(parseNote('A'), 'minor-pentatonic');
    expect(firstPentatonicBox(fretted('E4 B3 G3 D3 A2 E2', 7), scale)).toBeUndefined();
    expect(firstPentatonicBox({ ...guitar, strings: [] }, scale)).toBeUndefined();
  });
});

describe('pentatonicBoxes (US-304)', () => {
  const boxes = (root: string, type: ScaleType, instrument = guitar) =>
    pentatonicBoxes(instrument, createScale(parseNote(root), type)).map((box) =>
      shapeOf(box, instrument),
    );

  it('gives the five known shapes of A minor, from the root, two notes on each string', () => {
    expect(boxes('A', 'minor-pentatonic')).toEqual([
      '5-8 5-8 5-7 5-7 5-7 5-8',
      '8-10 8-10 7-9 7-10 7-10 8-10',
      '10-12 10-13 9-12 10-12 10-12 10-12',
      // The box of E starts on the open strings, the lowest it goes.
      '0-3 1-3 0-2 0-2 0-3 0-3',
      '3-5 3-5 2-5 2-5 3-5 3-5',
    ]);
  });

  it('starts with the same box as firstPentatonicBox, and the major uses its relative minor', () => {
    for (const root of ROOT_NOTES) {
      const scale = createScale(root, 'minor-pentatonic');
      expect(pentatonicBoxes(guitar, scale)[0]).toEqual(firstPentatonicBox(guitar, scale));
    }
    expect(boxes('C', 'major-pentatonic')).toEqual(boxes('A', 'minor-pentatonic'));
  });

  it('keeps every note in the scale and tells the frets each box covers', () => {
    const scale = createScale(parseNote('F#'), 'minor-pentatonic');
    for (const box of pentatonicBoxes(guitar, scale)) {
      for (const position of box.positions) {
        expect(findInScale(scale, pitchAt(guitar, position).note)).toBeDefined();
        expect(position.fret).toBeGreaterThanOrEqual(box.firstFret);
        expect(position.fret).toBeLessThanOrEqual(box.lastFret);
      }
      expect(box.positions).toHaveLength(12);
    }
  });

  it('leaves out boxes past the last fret, and has none for other scales', () => {
    expect(boxes('A', 'minor-pentatonic', fretted('E4 B3 G3 D3 A2 E2', 9))).toHaveLength(3);
    expect(boxes('A', 'major')).toEqual([]);
    expect(boxes('E', 'minor-pentatonic', bass)).toHaveLength(5);
  });
});
