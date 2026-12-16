import { describe, expect, it } from 'vitest';
import { progressionChords } from '../core/harmony/index.ts';
import { ROOT_NOTES } from '../core/pitch/index.ts';
import { InvalidContentError } from './errors.ts';
import { loadProgressions, parseProgression } from './progressions.ts';

describe('loadProgressions (US-404)', () => {
  it('loads the progressions in their order, and each one works in every key', () => {
    const progressions = loadProgressions();
    expect(progressions.map(({ id }) => id)).toEqual([
      'one-four-five',
      'pop-one-five-six-four',
      'two-five-one',
      'blues-twelve-bars',
      'minor-one-four-five',
      'minor-andalusian',
    ]);
    for (const { quality, chords, sevenths } of progressions) {
      for (const tonic of ROOT_NOTES) {
        expect(progressionChords(tonic, quality, chords, sevenths)).toHaveLength(chords.length);
      }
    }
  });

  it('refuses a degree outside the key and a file named for another id', () => {
    const good = {
      id: 'x',
      order: 1,
      title: 'X',
      quality: 'major',
      sevenths: false,
      chords: [{ degree: 1 }],
    };
    expect(parseProgression('content/progressions/x.json', good).id).toBe('x');
    expect(() =>
      parseProgression('content/progressions/x.json', { ...good, chords: [{ degree: 8 }] }),
    ).toThrow(InvalidContentError);
    expect(() => parseProgression('content/progressions/y.json', good)).toThrow(/file name/);
  });
});
