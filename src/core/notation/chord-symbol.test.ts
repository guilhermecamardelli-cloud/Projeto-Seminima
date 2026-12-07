import { describe, expect, it } from 'vitest';
import { createChord } from '../chord/index.ts';
import { parseNote } from '../pitch/index.ts';
import { formatChord } from './chord-symbol.ts';

describe('formatChord', () => {
  it.each([
    ['C', 'major', 'C'],
    ['A', 'minor', 'Am'],
    ['B', 'diminished', 'Bdim'],
    ['C', 'augmented', 'Caug'],
    ['F#', '7', 'F♯7'],
    ['C', 'maj7', 'C7M'],
    ['Bb', 'maj7', 'B♭7M'],
    ['A', 'm7', 'Am7'],
    ['B', 'm7b5', 'Bm7(♭5)'],
  ] as const)('%s %s is "%s"', (root, type, symbol) => {
    expect(formatChord(createChord(parseNote(root), type))).toBe(symbol);
  });
});
