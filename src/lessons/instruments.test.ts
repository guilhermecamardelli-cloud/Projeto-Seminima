import { describe, expect, it } from 'vitest';
import {
  InvalidPositionError,
  pitchAt,
  positionsOf,
  sameTuning,
  type InstrumentDefinition,
} from '../core/instrument/index.ts';
import { parsePitch, pitchToString } from '../core/pitch/index.ts';
import { InvalidContentError } from './errors.ts';
import { loadInstruments, loadKeyboards, parseInstrument } from './instruments.ts';
import { loadVoicings } from './voicings.ts';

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

function loadInstrument(id: string): InstrumentDefinition {
  const instrument = loadInstruments().find((candidate) => candidate.id === id);
  if (instrument === undefined) throw new Error(`Instrument not found: ${id}`);
  return instrument;
}

// US-201 and US-203: the same tuning and the same code, with each instrument's own frets.
describe.each([
  ['guitar-6-standard', 22, 'D6'],
  ['acoustic-steel-standard', 20, 'C6'],
  ['classical-nylon-standard', 19, 'B5'],
])('%s', (id, frets, highestPitch) => {
  const instrument = loadInstrument(id);

  it('has 6 strings in standard tuning', () => {
    expect(instrument.strings.map(({ open }) => pitchToString(open))).toEqual(
      'E4 B3 G3 D3 A2 E2'.split(' '),
    );
  });

  it(`goes up to fret ${frets}`, () => {
    expect(pitchToString(pitchAt(instrument, { string: 1, fret: frets }))).toBe(highestPitch);
    expect(() => pitchAt(instrument, { string: 1, fret: frets + 1 })).toThrow(InvalidPositionError);
  });

  it('maps positions to pitches and back', () => {
    expect(pitchToString(pitchAt(instrument, { string: 2, fret: 1 }))).toBe('C4');
    expect(positionsOf(instrument, parsePitch('A3'))).toEqual([
      { string: 3, fret: 2 },
      { string: 4, fret: 7 },
      { string: 5, fret: 12 },
      { string: 6, fret: 17 },
    ]);
  });
});

describe('parseInstrument', () => {
  it('accepts a new tuning as data only', () => {
    const instrument = parseInstrument(PATH, dropD);
    if (instrument.family !== 'fretted') throw new Error('not fretted');
    expect(pitchToString(pitchAt(instrument, { string: 6, fret: 7 }))).toBe('A2');
  });

  it.each([
    ['an unknown pitch', { strings: [{ index: 1, open: 'H4' }] }, /Invalid pitch: "H4"/],
    ['no strings', { strings: [] }, /strings/],
    ['strings out of order', { strings: dropD.strings.toReversed() }, /numbered 1 to N/],
    ['a marker past the last fret', { markers: [24] }, /frets that exist/],
    ['no frets', { frets: 0 }, /frets/],
    ['an unknown family', { family: 'harp' }, /family/],
    ['a keyboard with strings', { family: 'keyboard' }, /lowest|Unrecognized/],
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

// US-205: the basses are only data, on the same model.
describe('the basses', () => {
  it('have 4 and 5 strings, an octave below the lowest guitar strings', () => {
    expect(
      loadInstrument('bass-4-standard').strings.map(({ open }) => pitchToString(open)),
    ).toEqual('G2 D2 A1 E1'.split(' '));
    const five = loadInstrument('bass-5-standard');
    expect(five.strings.map(({ open }) => pitchToString(open))).toEqual(
      'G2 D2 A1 E1 B0'.split(' '),
    );
    expect(pitchToString(pitchAt(five, { string: 5, fret: 5 }))).toBe('E1');
  });

  it('come after the guitars and acoustic guitars, which have more strings', () => {
    const ids = loadInstruments().map(({ id }) => id);
    expect(ids[0]).toBe('guitar-6-standard');
    expect(ids.slice(-2)).toEqual(['bass-5-standard', 'bass-4-standard']);
  });
});

// US-202: the other tunings are guitars too, only with other open strings.
describe.each([
  ['guitar-6-drop-d', 'E4 B3 G3 D3 A2 D2'],
  ['guitar-6-dadgad', 'D4 A3 G3 D3 A2 D2'],
  ['guitar-6-half-step-down', 'Eb4 Bb3 Gb3 Db3 Ab2 Eb2'],
])('%s', (id, tuning) => {
  it('tunes its open strings', () => {
    expect(loadInstrument(id).strings.map(({ open }) => pitchToString(open))).toEqual(
      tuning.split(' '),
    );
  });

  it('has no voicings of the standard tuning and does not count as it for the lessons', () => {
    const instrument = loadInstrument(id);
    expect(loadVoicings(loadInstruments()).some((v) => v.instruments.includes(id))).toBe(false);
    expect(sameTuning(instrument, loadInstrument('guitar-6-standard'))).toBe(false);
  });
});

describe('keyboards (US-204)', () => {
  it('loads the keyboards apart from the fretted instruments, the smallest first', () => {
    expect(loadKeyboards().map(({ id }) => id)).toEqual(['keyboard-61', 'piano-88']);
    expect(loadInstruments().every(({ family }) => family === 'fretted')).toBe(true);
  });

  it('refuses a keyboard of less than an octave', () => {
    const small = { id: 'x', name: 'X', family: 'keyboard', lowest: 'C4', highest: 'B4' };
    expect(() => parseInstrument('content/instruments/x.json', small)).toThrow(/an octave/);
  });
});
