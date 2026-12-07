import { describe, expect, it } from 'vitest';
import { parseInterval } from '../interval/index.ts';
import { SCALE_FORMULAS } from '../scale/index.ts';
import { formatDegree } from './degree.ts';

describe('formatDegree', () => {
  it.each([
    ['P1', '1'],
    ['m2', '♭2'],
    ['M3', '3'],
    ['m3', '♭3'],
    ['P4', '4'],
    ['A4', '♯4'],
    ['d5', '♭5'],
    ['A5', '♯5'],
    ['d7', '♭♭7'],
    ['M9', '9'],
    ['d12', '♭12'],
  ])('shows %s as %s', (interval, degree) => {
    expect(formatDegree(parseInterval(interval))).toBe(degree);
  });

  it('matches the degrees of the scales in the glossary', () => {
    const degrees = (type: keyof typeof SCALE_FORMULAS) =>
      SCALE_FORMULAS[type].map(formatDegree).join(' ');
    expect(degrees('natural-minor')).toBe('1 2 ♭3 4 5 ♭6 ♭7');
    expect(degrees('blues')).toBe('1 ♭3 4 ♭5 5 ♭7');
  });
});
