import type { Chord, ChordType } from '../chord/index.ts';
import { intervalBetweenNotes } from '../interval/index.ts';
import type { Note } from '../pitch/index.ts';
import { createScale } from '../scale/index.ts';
import { romanNumeral, type RomanNumeral } from './key.ts';
import { chordOnDegree } from './stack.ts';

export type KeyQuality = 'major' | 'minor';

/** Tonic rests, subdominant moves away, dominant asks to go back to the tonic. */
export type HarmonicFunction = 'tonic' | 'subdominant' | 'dominant';

export interface FieldChord {
  readonly numeral: RomanNumeral;
  readonly chord: Chord;
}

export interface FieldDegree {
  /** From 1 (the tonic) to 7. */
  readonly degree: number;
  /** Numeral in the classical style, as in the R1 lessons: ii, vii°. */
  readonly triad: FieldChord;
  /** Numeral in the popular style (decisions 65 and 70): I7M, IIm7, V7, ♭VII7. */
  readonly seventh: FieldChord;
  readonly function: HarmonicFunction;
}

export interface HarmonicField {
  readonly tonic: Note;
  readonly quality: KeyQuality;
  /** One per degree of the scale: major, or natural minor for a minor key. */
  readonly degrees: readonly FieldDegree[];
  /**
   * The chords a minor key takes from harmonic minor (decision 63): the major V and the
   * diminished vii, which lead back to the tonic. Empty in a major key.
   */
  readonly borrowed: readonly FieldDegree[];
}

/** As in Chediak (decision 64): the degrees that share notes with I, IV or V share its role. */
const FUNCTIONS: Readonly<Record<KeyQuality, readonly HarmonicFunction[]>> = {
  major: ['tonic', 'subdominant', 'tonic', 'subdominant', 'dominant', 'tonic', 'dominant'],
  minor: ['tonic', 'subdominant', 'tonic', 'subdominant', 'dominant', 'subdominant', 'dominant'],
};

/** Degrees 5 and 7 of harmonic minor: V and vii°. */
const BORROWED_FROM_HARMONIC = [4, 6] as const;

/**
 * The harmonic field of a key (US-105): a triad and a seventh chord on each degree, with its
 * function. A minor key also lists the V and vii° of harmonic minor.
 */
export function harmonicField(tonic: Note, quality: KeyQuality): HarmonicField {
  const scale = createScale(tonic, quality === 'major' ? 'major' : 'natural-minor').notes;
  const degrees = scale.map((_, index) => fieldDegree(tonic, scale, index, quality));
  const harmonic = createScale(tonic, 'harmonic-minor').notes;
  const borrowed =
    quality === 'minor'
      ? BORROWED_FROM_HARMONIC.map((index) => fieldDegree(tonic, harmonic, index, quality))
      : [];
  return { tonic, quality, degrees, borrowed };
}

function fieldDegree(
  tonic: Note,
  scale: readonly Note[],
  index: number,
  quality: KeyQuality,
): FieldDegree {
  const degree = index + 1;
  const triad = chordOnDegree(scale, index, 3);
  const seventh = chordOnDegree(scale, index, 4);
  return {
    degree,
    triad: { numeral: romanNumeral(degree, triad.type), chord: triad },
    seventh: { numeral: seventhNumeral(tonic, degree, seventh), chord: seventh },
    function: FUNCTIONS[quality][index]!,
  };
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'] as const;

/** The quality written after the numeral, as in the chord symbols. */
const SEVENTH_SUFFIXES: Partial<Record<ChordType, string>> = {
  maj7: '7M',
  '7': '7',
  m7: 'm7',
  m7b5: 'm7(♭5)',
  dim7: '°7',
};

/**
 * The popular-style numeral of a seventh chord: the degree in upper case, a flat when the
 * degree is below the one of the major scale (♭III in a minor key), and the chord's quality.
 */
export function seventhNumeral(tonic: Note, degree: number, chord: Chord): RomanNumeral {
  const { quality } = intervalBetweenNotes(tonic, chord.root);
  const flat = quality === 'minor' || quality === 'diminished' ? '♭' : '';
  const suffix = SEVENTH_SUFFIXES[chord.type];
  if (suffix === undefined) throw new RangeError(`Not a seventh chord of a field: ${chord.type}`);
  return `${flat}${ROMAN[degree - 1]!}${suffix}`;
}
