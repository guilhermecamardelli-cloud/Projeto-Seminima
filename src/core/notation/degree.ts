import type { Interval, IntervalQuality } from '../interval/index.ts';

const NOTES_PER_OCTAVE = 7;
/** Unison, 4th and 5th: their unaltered form is perfect, so diminished is a single flat. */
const PERFECT_DEGREES: ReadonlySet<number> = new Set([1, 4, 5]);

const SIGNS: Readonly<Record<IntervalQuality, string>> = {
  diminished: '♭♭',
  minor: '♭',
  major: '',
  perfect: '',
  augmented: '♯',
};

/** Degree shown to the user, compared with the major scale of the root: "1", "♭3", "♯4". */
export function formatDegree(interval: Interval): string {
  const simple = ((interval.number - 1) % NOTES_PER_OCTAVE) + 1;
  const isFlat = interval.quality === 'diminished' && PERFECT_DEGREES.has(simple);
  return `${isFlat ? '♭' : SIGNS[interval.quality]}${interval.number}`;
}
