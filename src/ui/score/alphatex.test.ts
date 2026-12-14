import { describe, expect, it } from 'vitest';
import { sequenceBars } from '../../core/sequence/index.ts';
import { loadInstruments } from '../../lessons/instruments.ts';
import { tablatureTex } from './alphatex.ts';

const guitar = loadInstruments().find((i) => i.id === 'guitar-6-standard')!;

describe('tablatureTex', () => {
  it('writes the tuning from string 1, tablature only, and the figures of each bar', () => {
    const bars = sequenceBars([
      { notes: [{ string: 6, fret: 5 }], value: 'quarter' },
      { notes: [], value: 'eighth' },
      { notes: [{ string: 1, fret: 12 }], value: 'sixteenth' },
    ]);
    expect(tablatureTex({ instrument: guitar, bars })).toBe(
      '\\tuning (E4 B3 G3 D3 A2 E2)\n\\staff {tabs}\n.\n5.6.4 r.8 12.1.16 r.2 r.16',
    );
  });

  it('writes notes together as a chord, and ties the notes that go on', () => {
    const bars = sequenceBars([
      { notes: [], value: 'half' },
      { notes: [], value: 'quarter' },
      {
        notes: [
          { string: 5, fret: 7 },
          { string: 4, fret: 9 },
        ],
        value: 'half',
      },
    ]);
    expect(tablatureTex({ instrument: guitar, bars }).split('\n').slice(3)).toEqual([
      'r.2 r.4 (7.5 9.4).4 |',
      '(7.5{t} 9.4{t}).4 r.2 r.4',
    ]);
  });
});
