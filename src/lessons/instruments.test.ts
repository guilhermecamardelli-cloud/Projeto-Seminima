import { describe, expect, it } from 'vitest';
import { pitchAt } from '../core/instrument/index.ts';
import { pitchToString } from '../core/pitch/index.ts';
import { InvalidContentError } from './errors.ts';
import { loadInstruments, parseInstrument } from './instruments.ts';

const PATH = 'content/instruments/guitar-drop-d.json';

const dropD = {
  id: 'guitar-drop-d',
  name: 'Guitarra em Drop D',
  family: 'fretted',
  strings: [
    { index: 1, open: 'E4' },
    { index: 2, open: 'B3' },
    { index: 3, open: 'G3' },
    { index: 4, open: 'D3' },
    { index: 5, open: 'A2' },
    { index: 6, open: 'D2' },
  ],
  frets: 22,
  markers: [3, 5, 7, 9, 12],
};

describe('loadInstruments', () => {
  it('has the 6-string guitar in standard tuning', () => {
    const guitar = loadInstruments().find(({ id }) => id === 'guitar-6-standard');
    expect(guitar?.strings.map(({ open }) => pitchToString(open))).toEqual(
      'E4 B3 G3 D3 A2 E2'.split(' '),
    );
    expect(guitar?.frets).toBe(22);
  });
});

describe('parseInstrument', () => {
  it('accepts a new tuning as data only', () => {
    const instrument = parseInstrument(PATH, dropD);
    expect(pitchToString(pitchAt(instrument, { string: 6, fret: 7 }))).toBe('A2');
  });

  it.each([
    ['an unknown pitch', { strings: [{ index: 1, open: 'H4' }] }, /Invalid pitch: "H4"/],
    ['no strings', { strings: [] }, /strings/],
    ['strings out of order', { strings: dropD.strings.toReversed() }, /numbered 1 to N/],
    ['a marker past the last fret', { markers: [24] }, /frets that exist/],
    ['no frets', { frets: 0 }, /frets/],
    ['an unknown family', { family: 'keyboard' }, /family/],
    ['an unknown field', { fret: 22 }, /fret/],
    ['an id that is not kebab-case', { id: 'Drop D' }, /kebab-case/],
    ['an id different from the file name', { id: 'other' }, /file name must match/],
  ])('rejects %s', (_case, change, message) => {
    const parse = () => parseInstrument(PATH, { ...dropD, ...change });
    expect(parse).toThrow(InvalidContentError);
    expect(parse).toThrow(message);
    expect(parse).toThrow(PATH);
  });
});
