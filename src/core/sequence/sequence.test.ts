import { describe, expect, it } from 'vitest';
import type { InstrumentDefinition } from '../instrument/index.ts';
import { parsePitch, pitchToString } from '../pitch/index.ts';
import {
  addStep,
  duplicateStep,
  isRest,
  moveStep,
  removeStep,
  replaceStep,
  sameSequence,
  sequenceBeats,
  timeSteps,
  type NoteSequence,
  type SequenceStep,
} from './sequence.ts';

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

/** Power chords in a row: D5, then E5, a rest and one note. */
const d5: SequenceStep = {
  notes: [
    { string: 5, fret: 5 },
    { string: 4, fret: 7 },
  ],
  value: 'quarter',
};
const e5: SequenceStep = {
  notes: [
    { string: 5, fret: 7 },
    { string: 4, fret: 9 },
  ],
  value: 'eighth',
};
const rest: SequenceStep = { notes: [], value: 'half' };
const g: SequenceStep = { notes: [{ string: 1, fret: 3 }], value: 'sixteenth' };

const riff: NoteSequence = [d5, e5, rest, g];

describe('a sequence', () => {
  it('mixes steps of one, two or no notes', () => {
    expect(riff.map(isRest)).toEqual([false, false, true, false]);
  });

  it('adds a step at the end', () => {
    expect(addStep(addStep([], d5), rest)).toEqual([d5, rest]);
  });

  it('puts a step in place of another', () => {
    expect(replaceStep(riff, 2, g)).toEqual([d5, e5, g, g]);
  });

  it('duplicates a step right after it', () => {
    expect(duplicateStep(riff, 1)).toEqual([d5, e5, e5, rest, g]);
    expect(duplicateStep(riff, 3)).toEqual([...riff, g]);
  });

  it('removes a step', () => {
    expect(removeStep(riff, 0)).toEqual([e5, rest, g]);
    expect(removeStep([d5], 0)).toEqual([]);
  });

  it('moves a step one place earlier or later', () => {
    expect(moveStep(riff, 1, -1)).toEqual([e5, d5, rest, g]);
    expect(moveStep(riff, 1, 1)).toEqual([d5, rest, e5, g]);
  });

  it('keeps a step at either end where it is', () => {
    expect(moveStep(riff, 0, -1)).toBe(riff);
    expect(moveStep(riff, 3, 1)).toBe(riff);
  });

  it('does not change the sequence it was given', () => {
    const before = [...riff];
    moveStep(riff, 0, 1);
    duplicateStep(riff, 0);
    removeStep(riff, 0);
    replaceStep(riff, 0, g);
    expect(riff).toEqual(before);
  });

  it.each([-1, 4, 1.5, NaN])('rejects step %d', (index) => {
    expect(() => removeStep(riff, index)).toThrow(RangeError);
    expect(() => replaceStep(riff, index, g)).toThrow(RangeError);
    expect(() => duplicateStep(riff, index)).toThrow(RangeError);
    expect(() => moveStep(riff, index, 1)).toThrow(RangeError);
  });

  it('lasts the sum of its figures, rests included', () => {
    expect(sequenceBeats(riff)).toBe(1 + 0.5 + 2 + 0.25);
    expect(sequenceBeats([])).toBe(0);
  });
});

describe('timeSteps', () => {
  it('gives the sound and the length of each step at the tempo', () => {
    const timed = timeSteps(guitar, riff, 120);
    expect(timed.map(({ pitches }) => pitches.map(pitchToString))).toEqual([
      ['D3', 'A3'],
      ['E3', 'B3'],
      [],
      ['G4'],
    ]);
    expect(timed.map(({ seconds }) => seconds)).toEqual([0.5, 0.25, 1, 0.125]);
  });

  it('marks the bends and slides, which sound as a rise in pitch (US-802)', () => {
    const timed = timeSteps(
      guitar,
      [
        { notes: [{ string: 3, fret: 5 }], value: 'quarter' },
        { notes: [{ string: 3, fret: 7 }], value: 'quarter', technique: 'slide' },
        { notes: [{ string: 3, fret: 7 }], value: 'half', technique: 'bend' },
        { notes: [{ string: 3, fret: 7 }], value: 'quarter', technique: 'down' },
      ],
      60,
    );
    expect(timed.map(({ bend, slide }) => ({ bend, slide }))).toEqual([
      { bend: undefined, slide: undefined },
      { bend: undefined, slide: true },
      { bend: 2, slide: undefined },
      { bend: undefined, slide: undefined },
    ]);
  });

  it('keeps a whole note for four beats', () => {
    expect(timeSteps(guitar, [{ notes: [], value: 'whole' }], 60)[0]!.seconds).toBe(4);
  });

  it('leaves out the places that a shorter neck does not have', () => {
    const high: SequenceStep = { notes: [{ string: 1, fret: 15 }, ...d5.notes], value: 'quarter' };
    expect(timeSteps(guitar, [high], 60)[0]!.pitches.map(pitchToString)).toEqual(['D3', 'A3']);
  });
});

describe('sameSequence (US-312)', () => {
  it('is true for the same steps, whatever order the places of a step were marked in', () => {
    const swapped: SequenceStep = { notes: [...d5.notes].reverse(), value: d5.value };
    expect(sameSequence(riff, [swapped, e5, rest, g])).toBe(true);
    expect(sameSequence([], [])).toBe(true);
  });

  it('is false for another length, figure, place or order of steps', () => {
    expect(sameSequence(riff, [d5, e5, rest])).toBe(false);
    expect(sameSequence([rest], [{ notes: [], value: 'quarter' }])).toBe(false);
    expect(sameSequence([g], [{ notes: [{ string: 1, fret: 5 }], value: 'sixteenth' }])).toBe(
      false,
    );
    expect(sameSequence([d5, g], [g, d5])).toBe(false);
  });
});
