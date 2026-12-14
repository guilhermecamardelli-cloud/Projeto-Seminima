import { describe, expect, it } from 'vitest';
import { formatChord } from '../notation/index.ts';
import { parseNote } from '../pitch/index.ts';
import { harmonicField, type FieldDegree, type KeyQuality } from './field.ts';
import { majorKeyTriads } from './key.ts';

const field = (tonic: string, quality: KeyQuality) => harmonicField(parseNote(tonic), quality);
const triads = (degrees: readonly FieldDegree[]) =>
  degrees.map(({ triad }) => formatChord(triad.chord, 'letters')).join(' ');
const sevenths = (degrees: readonly FieldDegree[]) =>
  degrees.map(({ seventh }) => formatChord(seventh.chord, 'letters')).join(' ');

describe('harmonicField, major keys (US-105)', () => {
  it('has the numerals, the chords and the functions of C major', () => {
    const { degrees, borrowed } = field('C', 'major');
    expect(degrees.map(({ triad }) => triad.numeral)).toEqual([
      'I',
      'ii',
      'iii',
      'IV',
      'V',
      'vi',
      'vii°',
    ]);
    expect(degrees.map(({ seventh }) => seventh.numeral)).toEqual([
      'IMaj7',
      'IIm7',
      'IIIm7',
      'IVMaj7',
      'V7',
      'VIm7',
      'VIIm7(♭5)',
    ]);
    expect(sevenths(degrees)).toBe('C7M Dm7 Em7 F7M G7 Am7 Bm7(♭5)');
    expect(degrees.map((degree) => degree.function)).toEqual([
      'tonic',
      'subdominant',
      'tonic',
      'subdominant',
      'dominant',
      'tonic',
      'dominant',
    ]);
    expect(borrowed).toEqual([]);
  });

  it.each([
    ['G', 'G7M Am7 Bm7 C7M D7 Em7 F♯m7(♭5)'],
    ['F#', 'F♯7M G♯m7 A♯m7 B7M C♯7 D♯m7 E♯m7(♭5)'],
    ['Bb', 'B♭7M Cm7 Dm7 E♭7M F7 Gm7 Am7(♭5)'],
    ['Db', 'D♭7M E♭m7 Fm7 G♭7M A♭7 B♭m7 Cm7(♭5)'],
    ['E', 'E7M F♯m7 G♯m7 A7M B7 C♯m7 D♯m7(♭5)'],
  ])('has the seventh chords of %s major with its spelling', (tonic, expected) => {
    expect(sevenths(field(tonic, 'major').degrees)).toBe(expected);
  });

  it.each(['C', 'G', 'F#', 'Bb', 'Db', 'E'])('has the same triads as US-107 in %s', (tonic) => {
    const fromKey = majorKeyTriads(parseNote(tonic)).map(({ numeral, chord }) => ({
      numeral,
      chord,
    }));
    expect(field(tonic, 'major').degrees.map(({ triad }) => triad)).toEqual(fromKey);
  });
});

describe('harmonicField, minor keys (US-105)', () => {
  it('has natural minor on each degree, with flats on the lowered ones', () => {
    const { degrees } = field('A', 'minor');
    expect(triads(degrees)).toBe('Am Bdim C Dm Em F G');
    expect(degrees.map(({ triad }) => triad.numeral)).toEqual([
      'i',
      'ii°',
      'III',
      'iv',
      'v',
      'VI',
      'VII',
    ]);
    expect(sevenths(degrees)).toBe('Am7 Bm7(♭5) C7M Dm7 Em7 F7M G7');
    expect(degrees.map(({ seventh }) => seventh.numeral)).toEqual([
      'Im7',
      'IIm7(♭5)',
      '♭IIIMaj7',
      'IVm7',
      'Vm7',
      '♭VIMaj7',
      '♭VII7',
    ]);
  });

  it('gives each degree its function, as in Chediak', () => {
    expect(field('A', 'minor').degrees.map((degree) => degree.function)).toEqual([
      'tonic',
      'subdominant',
      'tonic',
      'subdominant',
      'dominant',
      'subdominant',
      'dominant',
    ]);
  });

  it('borrows the major V and the diminished vii from harmonic minor', () => {
    const { borrowed } = field('A', 'minor');
    expect(borrowed.map(({ degree }) => degree)).toEqual([5, 7]);
    expect(triads(borrowed)).toBe('E G♯dim');
    expect(sevenths(borrowed)).toBe('E7 G♯dim7');
    expect(borrowed.map(({ triad }) => triad.numeral)).toEqual(['V', 'vii°']);
    expect(borrowed.map(({ seventh }) => seventh.numeral)).toEqual(['V7', 'VII°7']);
    expect(borrowed.every((degree) => degree.function === 'dominant')).toBe(true);
  });

  it.each([
    ['E', 'Em7 F♯m7(♭5) G7M Am7 Bm7 C7M D7', 'B7 D♯dim7'],
    ['D', 'Dm7 Em7(♭5) F7M Gm7 Am7 B♭7M C7', 'A7 C♯dim7'],
    ['C#', 'C♯m7 D♯m7(♭5) E7M F♯m7 G♯m7 A7M B7', 'G♯7 B♯dim7'],
    ['G', 'Gm7 Am7(♭5) B♭7M Cm7 Dm7 E♭7M F7', 'D7 F♯dim7'],
    ['F', 'Fm7 Gm7(♭5) A♭7M B♭m7 Cm7 D♭7M E♭7', 'C7 Edim7'],
  ])('spells %s minor from its scale', (tonic, expected, borrowed) => {
    const result = field(tonic, 'minor');
    expect(sevenths(result.degrees)).toBe(expected);
    expect(sevenths(result.borrowed)).toBe(borrowed);
  });
});
