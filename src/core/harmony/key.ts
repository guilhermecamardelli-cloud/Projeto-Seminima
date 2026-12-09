import { CHORD_FORMULAS, CHORD_TYPES, type Chord, type ChordType } from '../chord/index.ts';
import { intervalBetweenNotes, intervalToString } from '../interval/index.ts';
import type { Note } from '../pitch/index.ts';
import { createScale, type Scale } from '../scale/index.ts';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'] as const;

/** Upper case is major, lower case minor; ° is diminished and + augmented. */
export type RomanNumeral = string;

export interface DegreeChord {
  /** From 1 (the tonic) to 7. */
  readonly degree: number;
  readonly numeral: RomanNumeral;
  readonly chord: Chord;
}

/**
 * The triads of a major key, one on each degree: I ii iii IV V vi vii°. They are stacked in
 * thirds with the notes of the scale, so they keep its spelling: F# major has C#, not Db.
 */
export function majorKeyTriads(tonic: Note): readonly DegreeChord[] {
  return degreeTriads(createScale(tonic, 'major'));
}

/** The I, IV and V of a major key: the chords of the first progression. */
export function oneFourFive(tonic: Note): readonly [DegreeChord, DegreeChord, DegreeChord] {
  const triads = majorKeyTriads(tonic);
  return [triads[0]!, triads[3]!, triads[4]!];
}

/** The numeral of a triad on a degree: 2 and minor is "ii", 7 and diminished is "vii°". */
export function romanNumeral(degree: number, type: ChordType): RomanNumeral {
  const numeral = ROMAN[degree - 1]!;
  switch (type) {
    case 'major':
      return numeral;
    case 'minor':
      return numeral.toLowerCase();
    case 'diminished':
      return `${numeral.toLowerCase()}°`;
    case 'augmented':
      return `${numeral}+`;
    default:
      throw new RangeError(`Not a triad: ${type}`);
  }
}

/** Every scale with seven notes has a triad on each degree: the 1st, 3rd and 5th from it. */
function degreeTriads(scale: Scale): readonly DegreeChord[] {
  return scale.notes.map((root, index) => {
    const third = scale.notes[(index + 2) % scale.notes.length]!;
    const fifth = scale.notes[(index + 4) % scale.notes.length]!;
    const type = triadType(root, third, fifth);
    const degree = index + 1;
    return {
      degree,
      numeral: romanNumeral(degree, type),
      chord: { root, type, notes: [root, third, fifth] },
    };
  });
}

const TRIADS = CHORD_TYPES.filter((type) => CHORD_FORMULAS[type].length === 3);

function triadType(root: Note, third: Note, fifth: Note): ChordType {
  const shape = [root, third, fifth].map((note) =>
    intervalToString(intervalBetweenNotes(root, note)),
  );
  const type = TRIADS.find((candidate) =>
    CHORD_FORMULAS[candidate].every(
      (interval, index) => intervalToString(interval) === shape[index],
    ),
  );
  if (type === undefined) throw new RangeError(`No triad is ${shape.join(' ')}`);
  return type;
}
