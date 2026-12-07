import { describe, expect, it } from 'vitest';
import {
  InvalidNoteError,
  LETTERS,
  noteToString,
  parseNote,
  pitchClassOf,
} from '../pitch/index.ts';
import { createScale, SCALE_FORMULAS, SCALE_TYPES, type ScaleType } from './scale.ts';

function notesOf(root: string, type: ScaleType): string {
  return createScale(parseNote(root), type).notes.map(noteToString).join(' ');
}

// US-103: each scale in at least 5 roots. The first note of each line is the root.
const EXPECTED_SCALES: Readonly<Record<ScaleType, readonly string[]>> = {
  major: [
    'C D E F G A B',
    'G A B C D E F#',
    'F# G# A# B C# D# E#',
    'Bb C D Eb F G A',
    'Db Eb F Gb Ab Bb C',
  ],
  'natural-minor': [
    'A B C D E F G',
    'E F# G A B C D',
    'D E F G A Bb C',
    'F# G# A B C# D E',
    'C D Eb F G Ab Bb',
  ],
  'harmonic-minor': [
    'A B C D E F G#',
    'E F# G A B C D#',
    'D E F G A Bb C#',
    'C D Eb F G Ab B',
    'G# A# B C# D# E F##',
  ],
  'melodic-minor': [
    'A B C D E F# G#',
    'E F# G A B C# D#',
    'D E F G A B C#',
    'C D Eb F G A B',
    'G# A# B C# D# E# F##',
  ],
  'major-pentatonic': ['C D E G A', 'G A B D E', 'E F# G# B C#', 'F# G# A# C# D#', 'Eb F G Bb C'],
  'minor-pentatonic': ['A C D E G', 'E G A B D', 'G Bb C D F', 'C# E F# G# B', 'F Ab Bb C Eb'],
  blues: ['A C D Eb E G', 'E G A Bb B D', 'G Bb C Db D F', 'C Eb F Gb G Bb', 'F# A B C C# E'],
};

describe.each(SCALE_TYPES)('%s scale', (type) => {
  it.each(EXPECTED_SCALES[type])('%s', (expected) => {
    const [root = ''] = expected.split(' ');
    expect(notesOf(root, type)).toBe(expected);
  });

  const roots = LETTERS.flatMap((letter) => [`${letter}b`, letter, `${letter}#`]);
  it.each(roots)('has distinct sounds, one per formula interval, from %s', (root) => {
    const { notes } = createScale(parseNote(root), type);
    expect(notes).toHaveLength(SCALE_FORMULAS[type].length);
    expect(new Set(notes.map(pitchClassOf)).size).toBe(notes.length);
  });
});

describe('createScale', () => {
  it('keeps the root and the type', () => {
    const root = parseNote('G');
    expect(createScale(root, 'major')).toMatchObject({ root, type: 'major' });
  });

  it.each(['major', 'natural-minor', 'harmonic-minor', 'melodic-minor'] as const)(
    'uses each letter once in the %s scale',
    (type) => {
      const letters = createScale(parseNote('F#'), type).notes.map((note) => note.letter);
      expect([...letters].sort()).toEqual([...LETTERS].sort());
    },
  );

  it.each([
    ['C', 'major', 'A', 'natural-minor'],
    ['C', 'major-pentatonic', 'A', 'minor-pentatonic'],
    ['Eb', 'major', 'C', 'natural-minor'],
  ] as const)('%s %s and its relative %s %s share the notes', (major, a, minor, b) => {
    expect(notesOf(major, a).split(' ').sort()).toEqual(notesOf(minor, b).split(' ').sort());
  });

  it('rejects roots whose scale needs more than a double accidental', () => {
    expect(() => notesOf('B##', 'major')).toThrow(InvalidNoteError);
  });
});
