import { CHORD_FORMULAS, CHORD_TYPES, type Chord } from '../chord/index.ts';
import { intervalBetweenNotes, intervalToString } from '../interval/index.ts';
import type { Note } from '../pitch/index.ts';

/**
 * The chord stacked in thirds on a degree of a seven-note scale, with the scale's own notes:
 * three of them make the triad, four the seventh chord. Its spelling is the scale's: F# major
 * has C#, not Db.
 */
export function chordOnDegree(scale: readonly Note[], index: number, size: 3 | 4): Chord {
  const notes = Array.from(
    { length: size },
    (_, step) => scale[(index + step * 2) % scale.length]!,
  );
  const root = notes[0]!;
  const shape = notes.map((note) => intervalToString(intervalBetweenNotes(root, note)));
  const type = CHORD_TYPES.find(
    (candidate) =>
      CHORD_FORMULAS[candidate].length === size &&
      CHORD_FORMULAS[candidate].every(
        (interval, step) => intervalToString(interval) === shape[step],
      ),
  );
  if (type === undefined) throw new RangeError(`No chord is ${shape.join(' ')}`);
  return { root, type, notes };
}
