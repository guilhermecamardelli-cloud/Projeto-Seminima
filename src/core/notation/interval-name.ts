import type { Interval, IntervalQuality } from '../interval/index.ts';

const QUALITY_NAMES: Readonly<Record<IntervalQuality, string>> = {
  diminished: 'diminuta',
  minor: 'menor',
  major: 'maior',
  perfect: 'justa',
  augmented: 'aumentada',
};

/** Name shown to the user, in Portuguese: "3ª maior", "5ª justa", "uníssono". */
export function formatInterval(interval: Interval): string {
  if (interval.number === 1 && interval.quality === 'perfect') {
    return 'uníssono';
  }
  return `${interval.number}ª ${QUALITY_NAMES[interval.quality]}`;
}
