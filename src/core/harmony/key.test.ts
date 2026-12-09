import { describe, expect, it } from 'vitest';
import { createChord } from '../chord/index.ts';
import { formatChord } from '../notation/index.ts';
import { noteToString, parseNote } from '../pitch/index.ts';
import { majorKeyTriads, oneFourFive, romanNumeral } from './key.ts';

const symbols = (chords: readonly { chord: Parameters<typeof formatChord>[0] }[]) =>
  chords.map(({ chord }) => formatChord(chord, 'letters')).join(' ');

/** The twelve major keys, with the spelling of their scales (flats for F and the flat keys). */
const TRIADS_BY_KEY: readonly (readonly [string, string])[] = [
  ['C', 'C Dm Em F G Am Bdim'],
  ['G', 'G Am Bm C D Em F♯dim'],
  ['D', 'D Em F♯m G A Bm C♯dim'],
  ['A', 'A Bm C♯m D E F♯m G♯dim'],
  ['E', 'E F♯m G♯m A B C♯m D♯dim'],
  ['B', 'B C♯m D♯m E F♯ G♯m A♯dim'],
  ['F#', 'F♯ G♯m A♯m B C♯ D♯m E♯dim'],
  ['Db', 'D♭ E♭m Fm G♭ A♭ B♭m Cdim'],
  ['Ab', 'A♭ B♭m Cm D♭ E♭ Fm Gdim'],
  ['Eb', 'E♭ Fm Gm A♭ B♭ Cm Ddim'],
  ['Bb', 'B♭ Cm Dm E♭ F Gm Adim'],
  ['F', 'F Gm Am B♭ C Dm Edim'],
];

describe('majorKeyTriads', () => {
  it('names each degree with its roman numeral', () => {
    const numerals = majorKeyTriads(parseNote('C')).map(({ numeral }) => numeral);
    expect(numerals).toEqual(['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°']);
  });

  it.each(TRIADS_BY_KEY)('%s major has %s', (tonic, expected) => {
    expect(symbols(majorKeyTriads(parseNote(tonic)))).toBe(expected);
  });

  it.each(TRIADS_BY_KEY)('the triads of %s major are the chords of the same name', (tonic) => {
    for (const { chord, degree } of majorKeyTriads(parseNote(tonic))) {
      expect(chord).toEqual(createChord(chord.root, chord.type));
      expect(degree).toBeGreaterThanOrEqual(1);
    }
  });

  it('spells the notes with the scale: F# major has E#, not F', () => {
    const vii = majorKeyTriads(parseNote('F#'))[6]!;
    expect(vii.chord.notes.map(noteToString)).toEqual(['E#', 'G#', 'B']);
  });

  it('works with the keys spelled the other way too', () => {
    expect(symbols(majorKeyTriads(parseNote('Gb')))).toBe('G♭ A♭m B♭m C♭ D♭ E♭m Fdim');
    expect(symbols(majorKeyTriads(parseNote('C#')))).toBe('C♯ D♯m E♯m F♯ G♯ A♯m B♯dim');
  });

  it.each([
    ['C', 7, 'B', 'diminished'],
    ['D', 2, 'E', 'minor'],
  ] as const)('in %s major, degree %i is %s %s', (tonic, degree, root, type) => {
    const found = majorKeyTriads(parseNote(tonic))[degree - 1]!;
    expect([noteToString(found.chord.root), found.chord.type]).toEqual([root, type]);
  });
});

describe('oneFourFive', () => {
  it.each([
    ['C', 'C F G'],
    ['G', 'G C D'],
    ['F#', 'F♯ B C♯'],
    ['Bb', 'B♭ E♭ F'],
    ['E', 'E A B'],
  ])('in %s major is %s', (tonic, expected) => {
    const chords = oneFourFive(parseNote(tonic));
    expect(symbols(chords)).toBe(expected);
    expect(chords.map(({ numeral }) => numeral)).toEqual(['I', 'IV', 'V']);
  });
});

describe('romanNumeral', () => {
  it.each([
    [1, 'major', 'I'],
    [2, 'minor', 'ii'],
    [7, 'diminished', 'vii°'],
    [3, 'augmented', 'III+'],
    [6, 'minor', 'vi'],
  ] as const)('degree %i, %s, is %s', (degree, type, expected) => {
    expect(romanNumeral(degree, type)).toBe(expected);
  });

  it('only names triads', () => {
    expect(() => romanNumeral(5, '7')).toThrow(RangeError);
  });
});
