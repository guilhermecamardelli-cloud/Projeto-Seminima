import { describe, expect, it } from 'vitest';
import { formatChord } from '../core/notation/index.ts';
import { InvalidContentError } from './errors.ts';
import { loadInstruments } from './instruments.ts';
import { loadVoicings, parseVoicing } from './voicings.ts';

const instruments = loadInstruments();
const PATH = 'content/voicings/c-major-open.json';

const cMajor = {
  id: 'c-major-open',
  chord: { root: 'C', type: 'major' },
  instruments: ['guitar-6-standard'],
  frets: [0, 1, 0, 2, 3, null],
  fingers: [null, 1, null, 2, 3, null],
};

describe('loadVoicings', () => {
  const voicings = loadVoicings(instruments);

  // Decision 29: the chords of the beginner curriculum.
  it('has a voicing for each chord of the beginner curriculum, and the CAGED minor forms', () => {
    const chords = voicings.map(({ chord }) => formatChord(chord, 'letters')).sort();
    expect(chords).toEqual(
      [
        ...['C', 'A', 'G', 'E', 'D', 'F', 'Am', 'Em', 'Dm', 'A7', 'B7', 'C7', 'D7', 'E7', 'G7'],
        // US-313: the open C and G minor, so that the five CAGED forms exist for minor chords.
        ...['Cm', 'Gm'],
      ].sort(),
    );
  });

  // Every file is checked against core/chord when it loads: loading them all is the test.
  it('fits the guitar and both acoustic guitars', () => {
    for (const voicing of voicings) {
      expect(voicing.instruments.toSorted()).toEqual(
        ['acoustic-steel-standard', 'classical-nylon-standard', 'guitar-6-standard'].toSorted(),
      );
    }
  });
});

describe('parseVoicing', () => {
  it('accepts a voicing whose notes are all in the chord', () => {
    expect(parseVoicing(PATH, cMajor, instruments).chord.type).toBe('major');
  });

  it.each([
    ['a note outside the chord', { frets: [0, 1, 0, 2, 2, null] }, /plays B, outside the chord/],
    [
      'no root',
      { frets: [0, null, 0, null, null, null], fingers: Array(6).fill(null) },
      /does not play the root/,
    ],
    ['an unknown instrument', { instruments: ['banjo'] }, /no instrument "banjo"/],
    ['an unknown chord type', { chord: { root: 'C', type: 'sus4' } }, /type/],
    ['an unknown root', { chord: { root: 'H', type: 'major' } }, /Invalid note: "H"/],
    ['a finger on an open string', { fingers: [1, 1, null, 2, 3, null] }, /fretted strings/],
    ['a finger number past 4', { fingers: [null, 5, null, 2, 3, null] }, /fingers/],
    ['an id different from the file name', { id: 'other' }, /file name must match/],
  ])('rejects %s', (_case, change, message) => {
    const parse = () => parseVoicing(PATH, { ...cMajor, ...change }, instruments);
    expect(parse).toThrow(InvalidContentError);
    expect(parse).toThrow(message);
    expect(parse).toThrow(PATH);
  });
});
