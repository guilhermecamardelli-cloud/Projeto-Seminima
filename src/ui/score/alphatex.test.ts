import { describe, expect, it } from 'vitest';
import { sequenceBars } from '../../core/sequence/index.ts';
import { loadInstruments } from '../../lessons/instruments.ts';
import { scoreTex } from './alphatex.ts';

const guitar = loadInstruments().find((i) => i.id === 'guitar-6-standard')!;

describe('scoreTex', () => {
  it('writes the tuning from string 1, the staff an octave up over the tablature, and the bars', () => {
    const bars = sequenceBars([
      { notes: [{ string: 6, fret: 5 }], value: 'quarter' },
      { notes: [], value: 'eighth' },
      { notes: [{ string: 1, fret: 12 }], value: 'sixteenth' },
    ]);
    expect(scoreTex({ instrument: guitar, bars })).toBe(
      '\\tuning (E4 B3 G3 D3 A2 E2)\n\\staff {score tabs}\n\\displaytranspose 12\n.\n5.6.4 r.8 12.1.16 r.2 r.16',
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
    expect(scoreTex({ instrument: guitar, bars }).split('\n').slice(4)).toEqual([
      'r.2 r.4 (7.5 9.4).4 |',
      '(7.5{t} 9.4{t}).4 r.2 r.4',
    ]);
  });

  it('spells the black keys as the neck does, with sharps (US-702)', () => {
    const bars = sequenceBars([
      { notes: [{ string: 1, fret: 2 }], value: 'whole' },
      { notes: [{ string: 6, fret: 1 }], value: 'half' },
      {
        notes: [
          { string: 6, fret: 1 },
          { string: 5, fret: 1 },
        ],
        value: 'half',
      },
    ]);
    expect(scoreTex({ instrument: guitar, bars }).split('\n').slice(4)).toEqual([
      '2.1{acc forcesharp}.1 |',
      '1.6.2 (1.6 1.5{acc forcesharp}).2',
    ]);
  });

  it('writes the techniques of the steps, legato and slide on the note they leave (US-801)', () => {
    const bars = sequenceBars([
      { notes: [{ string: 3, fret: 5 }], value: 'quarter', technique: 'down' },
      { notes: [{ string: 3, fret: 7 }], value: 'quarter', technique: 'legato' },
      { notes: [{ string: 3, fret: 9 }], value: 'quarter', technique: 'slide' },
      { notes: [{ string: 2, fret: 8 }], value: 'eighth', technique: 'bend' },
      { notes: [{ string: 2, fret: 8 }], value: 'eighth', technique: 'up' },
      { notes: [{ string: 1, fret: 5 }], value: 'whole', technique: 'vibrato' },
    ]);
    expect(scoreTex({ instrument: guitar, bars }).split('\n').slice(4)).toEqual([
      '5.3{h}.4{sd} 7.3{sl}.4 9.3.4 8.2{b (0 4)}.8 8.2.8{su} |',
      '5.1{v}.1',
    ]);
  });
});
