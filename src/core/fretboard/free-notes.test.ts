import { describe, expect, it } from 'vitest';
import type { InstrumentDefinition } from '../instrument/index.ts';
import { parsePitch, pitchToString } from '../pitch/index.ts';
import { freeNotesOn, isMarked, sharesString, toggleNote, type FreeNotes } from './free-notes.ts';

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

const root = { string: 5, fret: 5 };
const fifth = { string: 4, fret: 7 };

const pitches = (notes: FreeNotes) =>
  freeNotesOn(guitar, notes).map(({ pitch }) => pitchToString(pitch));

describe('free notes', () => {
  it('keeps the marks in the order they were made', () => {
    expect(toggleNote(toggleNote([], fifth), root)).toEqual([fifth, root]);
  });

  it('takes away only the mark that is pressed again', () => {
    const notes = [root, fifth];
    expect(toggleNote(notes, { ...root })).toEqual([fifth]);
    expect(isMarked(notes, { string: 5, fret: 7 })).toBe(false);
    expect(isMarked(notes, { ...fifth })).toBe(true);
  });

  it('plays a D5 with fret 5 of string 5 and fret 7 of string 4', () => {
    expect(pitches([root, fifth])).toEqual(['D3', 'A3']);
  });

  it('leaves out the marks that a shorter neck does not have', () => {
    expect(pitches([{ string: 1, fret: 13 }, root, { string: 7, fret: 0 }])).toEqual(['D3']);
  });

  it('tells when two notes are on the same string', () => {
    expect(sharesString([])).toBe(false);
    expect(sharesString([root, fifth])).toBe(false);
    expect(sharesString([root, fifth, { string: 5, fret: 7 }])).toBe(true);
  });
});
