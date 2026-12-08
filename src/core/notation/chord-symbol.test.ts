import { describe, expect, it } from 'vitest';
import { createChord } from '../chord/index.ts';
import { parseNote } from '../pitch/index.ts';
import { formatChord } from './chord-symbol.ts';

describe('formatChord', () => {
  it.each([
    ['C', 'major', 'C', 'Dó'],
    ['A', 'minor', 'Am', 'Lám'],
    ['B', 'diminished', 'Bdim', 'Sidim'],
    ['C', 'augmented', 'Caug', 'Dóaug'],
    ['F#', '7', 'F♯7', 'Fá♯7'],
    ['C', 'maj7', 'C7M', 'Dó7M'],
    ['Bb', 'maj7', 'B♭7M', 'Si♭7M'],
    ['A', 'm7', 'Am7', 'Lám7'],
    ['B', 'm7b5', 'Bm7(♭5)', 'Sim7(♭5)'],
  ] as const)('%s %s is "%s" or "%s"', (root, type, letters, solfege) => {
    const chord = createChord(parseNote(root), type);
    expect(formatChord(chord, 'letters')).toBe(letters);
    expect(formatChord(chord, 'solfege')).toBe(solfege);
  });
});
