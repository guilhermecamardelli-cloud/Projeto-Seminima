import { describe, expect, it } from 'vitest';
import { parseNote } from '../pitch/index.ts';
import { formatNote } from './note-name.ts';

describe('formatNote', () => {
  it.each([
    ['C', 'C'],
    ['B', 'B'],
    ['F#', 'F♯'],
    ['Bb', 'B♭'],
    ['F##', 'F♯♯'],
    ['Bbb', 'B♭♭'],
  ])('%s is shown as "%s"', (text, expected) => {
    expect(formatNote(parseNote(text))).toBe(expected);
  });
});
