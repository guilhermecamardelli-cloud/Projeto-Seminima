import { describe, expect, it } from 'vitest';
import { parseNote } from '../pitch/index.ts';
import { formatNote } from './note-name.ts';

describe('formatNote', () => {
  it.each([
    ['C', 'C', 'Dó'],
    ['D', 'D', 'Ré'],
    ['E', 'E', 'Mi'],
    ['F', 'F', 'Fá'],
    ['G', 'G', 'Sol'],
    ['A', 'A', 'Lá'],
    ['B', 'B', 'Si'],
    ['C#', 'C♯', 'Dó♯'],
    ['Bb', 'B♭', 'Si♭'],
    ['F##', 'F♯♯', 'Fá♯♯'],
    ['Bbb', 'B♭♭', 'Si♭♭'],
  ])('%s is shown as "%s" or "%s"', (text, letters, solfege) => {
    const note = parseNote(text);
    expect(formatNote(note, 'letters')).toBe(letters);
    expect(formatNote(note, 'solfege')).toBe(solfege);
  });
});
