import { describe, expect, it } from 'vitest';
import { formatChord } from '../notation/index.ts';
import { parseNote, pitchToString } from '../pitch/index.ts';
import { createChord } from '../chord/index.ts';
import { backingPitches, progressionChords } from './progression.ts';

const names = (chords: ReturnType<typeof progressionChords>) =>
  chords.map((chord) => formatChord(chord, 'letters'));

describe('progressionChords (US-404)', () => {
  it('takes the triads of the key, or its seventh chords', () => {
    const steps = [{ degree: 1 }, { degree: 4 }, { degree: 5 }, { degree: 6 }];
    expect(names(progressionChords(parseNote('G'), 'major', steps, false))).toEqual([
      'G',
      'C',
      'D',
      'Em',
    ]);
    expect(
      names(progressionChords(parseNote('C'), 'major', [{ degree: 2 }, { degree: 5 }], true)),
    ).toEqual(['Dm7', 'G7']);
  });

  it('plays the major V in a minor key, and another type when asked', () => {
    const minor = progressionChords(
      parseNote('A'),
      'minor',
      [{ degree: 1 }, { degree: 5 }, { degree: 7 }],
      false,
    );
    expect(names(minor)).toEqual(['Am', 'E', 'G']);
    const blues = progressionChords(
      parseNote('E'),
      'major',
      [
        { degree: 1, type: '7' },
        { degree: 4, type: '7' },
      ],
      false,
    );
    expect(names(blues)).toEqual(['E7', 'A7']);
  });
});

describe('backingPitches (US-404)', () => {
  it('puts the root in the bass and the chord in close position above', () => {
    const { bass, chord } = backingPitches(createChord(parseNote('C'), 'major'));
    expect(pitchToString(bass)).toBe('C3');
    expect(chord.map(pitchToString)).toEqual(['C4', 'E4', 'G4']);
    const g7 = backingPitches(createChord(parseNote('G'), '7'));
    expect(pitchToString(g7.bass)).toBe('G2');
    expect(g7.chord.map(pitchToString)).toEqual(['G3', 'B3', 'D4', 'F4']);
  });
});
