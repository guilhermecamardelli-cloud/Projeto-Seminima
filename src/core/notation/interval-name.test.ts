import { describe, expect, it } from 'vitest';
import { parseInterval } from '../interval/index.ts';
import { formatInterval } from './interval-name.ts';

describe('formatInterval', () => {
  it.each([
    ['P1', 'uníssono'],
    ['A1', '1ª aumentada'],
    ['m2', '2ª menor'],
    ['M2', '2ª maior'],
    ['m3', '3ª menor'],
    ['M3', '3ª maior'],
    ['P4', '4ª justa'],
    ['A4', '4ª aumentada'],
    ['d5', '5ª diminuta'],
    ['P5', '5ª justa'],
    ['m6', '6ª menor'],
    ['M6', '6ª maior'],
    ['m7', '7ª menor'],
    ['M7', '7ª maior'],
    ['P8', '8ª justa'],
    ['M10', '10ª maior'],
  ])('%s is "%s"', (text, name) => {
    expect(formatInterval(parseInterval(text))).toBe(name);
  });
});
