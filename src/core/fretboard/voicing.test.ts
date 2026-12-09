import { describe, expect, it } from 'vitest';
import { intervalToString } from '../interval/index.ts';
import type { InstrumentDefinition } from '../instrument/index.ts';
import { parseNote, parsePitch, pitchToString } from '../pitch/index.ts';
import {
  InvalidVoicingError,
  mutedStrings,
  voicingNotes,
  voicingProblem,
  type ChordVoicing,
} from './voicing.ts';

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

const cMajor: ChordVoicing = {
  id: 'c-major-open',
  chord: { root: parseNote('C'), type: 'major' },
  instruments: ['guitar'],
  frets: [0, 1, 0, 2, 3, null],
  fingers: [null, 1, null, 2, 3, null],
};

const voicing = (change: Partial<ChordVoicing>): ChordVoicing => ({ ...cMajor, ...change });

describe('voicingNotes', () => {
  it('gives what sounds on each played string, from the thickest up', () => {
    const notes = voicingNotes(guitar, cMajor);
    expect(notes.map(({ pitch }) => pitchToString(pitch))).toEqual(['C3', 'E3', 'G3', 'C4', 'E4']);
    expect(notes.map(({ interval }) => intervalToString(interval))).toEqual([
      'P1',
      'M3',
      'P5',
      'P1',
      'M3',
    ]);
    expect(notes.map(({ finger }) => finger)).toEqual([3, 2, null, 1, null]);
    expect(notes[0]?.position).toEqual({ string: 5, fret: 3 });
  });

  it('spells the notes as in the chord', () => {
    const fMinor = voicing({
      id: 'f-minor-barre',
      chord: { root: parseNote('F'), type: 'minor' },
      frets: [1, 1, 1, 3, 3, 1],
      fingers: [1, 1, 1, 4, 3, 1],
    });
    expect(voicingNotes(guitar, fMinor).map(({ note }) => note)).toContainEqual(parseNote('Ab'));
  });

  it('throws for a voicing with a problem', () => {
    expect(() => voicingNotes(guitar, voicing({ frets: [0, 1, 0, 2, 2, null] }))).toThrow(
      InvalidVoicingError,
    );
  });
});

describe('mutedStrings', () => {
  it('lists the strings that are not played', () => {
    expect(mutedStrings(voicing({ frets: [2, 3, 2, 0, null, null] }))).toEqual([5, 6]);
    expect(mutedStrings(voicing({ frets: [0, 0, 1, 2, 2, 0] }))).toEqual([]);
  });
});

describe('voicingProblem', () => {
  it('accepts a good voicing', () => {
    expect(voicingProblem(guitar, cMajor)).toBeUndefined();
  });

  it.each([
    ['another instrument', { instruments: ['bass'] }, /not written for "guitar"/],
    ['a missing string', { frets: [0, 1, 0, 2, 3] }, /one fret and one finger/],
    ['a missing finger', { fingers: [null, 1, null, 2, 3] }, /one fret and one finger/],
    ['a fret past the neck', { frets: [0, 1, 0, 2, 13, null] }, /past fret 12/],
    ['a note outside the chord', { frets: [0, 1, 0, 2, 2, null] }, /plays B, outside the chord/],
    ['no root', { frets: [0, null, 0, null, null, null] }, /does not play the root/],
  ])('rejects %s', (_case, change, message) => {
    expect(voicingProblem(guitar, voicing(change))).toMatch(message);
  });
});
