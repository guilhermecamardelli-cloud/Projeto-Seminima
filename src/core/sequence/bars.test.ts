import { describe, expect, it } from 'vitest';
import type { FreeNotes } from '../fretboard/index.ts';
import type { NoteValue } from '../rhythm/index.ts';
import { sequenceBars, type Bar } from './bars.ts';
import type { NoteSequence, SequenceStep } from './sequence.ts';

const a: FreeNotes = [{ string: 6, fret: 5 }];
const power: FreeNotes = [
  { string: 6, fret: 5 },
  { string: 5, fret: 7 },
];
const note = (value: NoteValue, notes: FreeNotes = a): SequenceStep => ({ notes, value });
const rest = (value: NoteValue): SequenceStep => ({ notes: [], value });

/** step:value, with a t for a tied figure and r for a rest. */
function describeBars(bars: readonly Bar[]): string[] {
  return bars.map((bar) =>
    bar
      .map(
        (w) => `${w.step ?? '-'}:${w.value}${w.notes.length === 0 ? 'r' : ''}${w.tied ? 't' : ''}`,
      )
      .join(' '),
  );
}

describe('sequenceBars', () => {
  it('writes nothing for an empty sequence', () => {
    expect(sequenceBars([])).toEqual([]);
  });

  it('keeps steps that fit, one bar after the other', () => {
    const sequence: NoteSequence = [
      note('quarter'),
      note('quarter'),
      note('half'),
      note('half', power),
      note('half'),
    ];
    expect(describeBars(sequenceBars(sequence))).toEqual([
      '0:quarter 1:quarter 2:half',
      '3:half 4:half',
    ]);
  });

  it('keeps the places and the step of each figure', () => {
    const [bar] = sequenceBars([note('whole', power)]);
    expect(bar).toEqual([{ step: 0, notes: power, value: 'whole', tied: false }]);
  });

  it('completes the last bar with rests, the longest first', () => {
    expect(describeBars(sequenceBars([note('eighth')]))).toEqual([
      '0:eighth -:halfr -:quarterr -:eighthr',
    ]);
  });

  it('ties a step that crosses the barline into the next bar', () => {
    const sequence: NoteSequence = [note('half'), note('quarter'), note('half', power)];
    expect(describeBars(sequenceBars(sequence))).toEqual([
      '0:half 1:quarter 2:quarter',
      '2:quartert -:halfr -:quarterr',
    ]);
  });

  it('splits each piece into figures that add up, the longest first', () => {
    // Three sixteenths, then a whole note: 13 sixteenths are left in the bar, 3 go on.
    const sequence: NoteSequence = [
      note('sixteenth'),
      note('sixteenth'),
      note('sixteenth'),
      note('whole'),
    ];
    expect(describeBars(sequenceBars(sequence))).toEqual([
      '0:sixteenth 1:sixteenth 2:sixteenth 3:half 3:quartert 3:sixteentht',
      '3:eightht 3:sixteentht -:halfr -:quarterr -:sixteenthr',
    ]);
  });

  it('splits a rest at the barline without tying it', () => {
    const sequence: NoteSequence = [note('half'), note('quarter'), rest('half'), note('half')];
    expect(describeBars(sequenceBars(sequence))).toEqual([
      '0:half 1:quarter 2:quarterr',
      '2:quarterr 3:half -:quarterr',
    ]);
  });

  it('fits a figure longer than the bar over several bars', () => {
    expect(describeBars(sequenceBars([note('whole')], 1))).toEqual([
      '0:quarter',
      '0:quartert',
      '0:quartert',
      '0:quartert',
    ]);
  });

  it('uses bars of other sizes', () => {
    expect(describeBars(sequenceBars([note('half'), note('half')], 3))).toEqual([
      '0:half 1:quarter',
      '1:quartert -:halfr',
    ]);
  });

  it('refuses a bar that is not a whole number of beats from 1', () => {
    expect(() => sequenceBars([], 0)).toThrow(RangeError);
    expect(() => sequenceBars([], 2.5)).toThrow(RangeError);
  });

  it('keeps the technique of a step on its first figure only (US-801)', () => {
    const bars = sequenceBars([
      { notes: [], value: 'half' },
      { notes: [], value: 'quarter' },
      { notes: [{ string: 3, fret: 7 }], value: 'half', technique: 'bend' },
    ]);
    expect(bars.flat().map(({ technique }) => technique)).toEqual([
      undefined,
      undefined,
      'bend',
      undefined,
      undefined,
      undefined,
    ]);
  });
});
