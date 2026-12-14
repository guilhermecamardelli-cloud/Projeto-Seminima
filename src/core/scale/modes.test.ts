import { describe, expect, it } from 'vitest';
import { intervalToString } from '../interval/index.ts';
import { noteToString, parseNote } from '../pitch/index.ts';
import { MODE_FORMULAS, MODES, createMode, type ModeName } from './modes.ts';
import { SCALE_FORMULAS } from './scale.ts';

const notes = (root: string, mode: ModeName) =>
  createMode(parseNote(root), mode).notes.map(noteToString).join(' ');

describe('modes of the major scale (US-105)', () => {
  it('has each mode built on one degree of C major, with the white keys only', () => {
    expect(MODES.map((mode, index) => notes('CDEFGAB'[index]!, mode))).toEqual([
      'C D E F G A B',
      'D E F G A B C',
      'E F G A B C D',
      'F G A B C D E',
      'G A B C D E F',
      'A B C D E F G',
      'B C D E F G A',
    ]);
  });

  it.each([
    ['ionian', 'P1 M2 M3 P4 P5 M6 M7'],
    ['dorian', 'P1 M2 m3 P4 P5 M6 m7'],
    ['phrygian', 'P1 m2 m3 P4 P5 m6 m7'],
    ['lydian', 'P1 M2 M3 A4 P5 M6 M7'],
    ['mixolydian', 'P1 M2 M3 P4 P5 M6 m7'],
    ['aeolian', 'P1 M2 m3 P4 P5 m6 m7'],
    ['locrian', 'P1 m2 m3 P4 d5 m6 m7'],
  ] as const)('%s is %s', (mode, formula) => {
    expect(MODE_FORMULAS[mode].map(intervalToString).join(' ')).toBe(formula);
  });

  it('matches the major and natural minor scales for ionian and aeolian', () => {
    expect(MODE_FORMULAS.ionian).toEqual(SCALE_FORMULAS.major);
    expect(MODE_FORMULAS.aeolian).toEqual(SCALE_FORMULAS['natural-minor']);
  });

  it.each([
    ['D', 'dorian', 'C'],
    ['F#', 'phrygian', 'D'],
    ['Bb', 'lydian', 'F'],
    ['A', 'mixolydian', 'D'],
    ['C#', 'aeolian', 'E'],
    ['E', 'locrian', 'F'],
    ['Eb', 'ionian', 'Eb'],
  ] as const)('%s %s comes from %s major', (root, mode, parent) => {
    expect(noteToString(createMode(parseNote(root), mode).parent)).toBe(parent);
  });

  it('spells each mode with the notes of its parent scale', () => {
    expect(notes('F#', 'phrygian')).toBe('F# G A B C# D E');
    expect(notes('Bb', 'lydian')).toBe('Bb C D E F G A');
    expect(notes('G#', 'locrian')).toBe('G# A B C# D E F#');
    expect(notes('Eb', 'dorian')).toBe('Eb F Gb Ab Bb C Db');
  });
});
