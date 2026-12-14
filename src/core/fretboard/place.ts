import { positionsOf, type FretPosition, type InstrumentDefinition } from '../instrument/index.ts';
import type { Pitch } from '../pitch/index.ts';

/** More than any fret: a pitch left without a place costs more than any position. */
const UNPLACED = 1000;

/**
 * Places pitches that sound together, each on a string of its own, as near the nut as possible
 * (US-703): for a score file that has the notes but not the strings and frets. The answer keeps
 * the order of the pitches; a pitch that has no string left, or is out of reach, is undefined.
 */
export function placeTogether(
  instrument: InstrumentDefinition,
  pitches: readonly Pitch[],
): readonly (FretPosition | undefined)[] {
  const options = pitches.map((pitch) => positionsOf(instrument, pitch));
  let best: (FretPosition | undefined)[] = pitches.map(() => undefined);
  let bestCost = UNPLACED * pitches.length + 1;
  const chosen: (FretPosition | undefined)[] = [];

  function cost(): number {
    const frets = chosen.flatMap((place) => (place ? [place.fret] : []));
    const unplaced = chosen.length - frets.length;
    return unplaced * UNPLACED + (frets.length > 0 ? Math.max(...frets) : 0);
  }

  function search(index: number, used: ReadonlySet<number>) {
    if (index === pitches.length) {
      const total = cost();
      if (total < bestCost) {
        bestCost = total;
        best = [...chosen];
      }
      return;
    }
    for (const place of options[index]!) {
      if (used.has(place.string)) continue;
      chosen.push(place);
      search(index + 1, new Set([...used, place.string]));
      chosen.pop();
    }
    chosen.push(undefined);
    search(index + 1, used);
    chosen.pop();
  }

  search(0, new Set());
  return best;
}
