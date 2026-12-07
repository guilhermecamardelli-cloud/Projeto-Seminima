import { describe, expect, it } from 'vitest';
import { InvalidNoteError } from './errors.ts';
import { areEnharmonic, noteToString, parseNote, pitchClassOf } from './note.ts';

describe('parseNote', () => {
  it.each([
    ['C', { letter: 'C', accidental: 0 }],
    ['F#', { letter: 'F', accidental: 1 }],
    ['Bb', { letter: 'B', accidental: -1 }],
    ['F##', { letter: 'F', accidental: 2 }],
    ['Bbb', { letter: 'B', accidental: -2 }],
    ['C♯', { letter: 'C', accidental: 1 }],
    ['E♭', { letter: 'E', accidental: -1 }],
  ])('reads %s', (text, expected) => {
    expect(parseNote(text)).toEqual(expected);
  });

  it.each(['', 'H', 'c', 'C#b', 'C###', 'Dó', 'C4', ' C'])('rejects "%s"', (text) => {
    expect(() => parseNote(text)).toThrow(InvalidNoteError);
  });
});

describe('noteToString', () => {
  it.each(['C', 'F#', 'Bb', 'F##', 'Bbb'])('writes %s back as it was read', (text) => {
    expect(noteToString(parseNote(text))).toBe(text);
  });
});

describe('pitchClassOf', () => {
  it.each([
    ['C', 0],
    ['C#', 1],
    ['D', 2],
    ['D#', 3],
    ['E', 4],
    ['F', 5],
    ['F#', 6],
    ['G', 7],
    ['G#', 8],
    ['A', 9],
    ['A#', 10],
    ['B', 11],
    ['Cb', 11],
    ['B#', 0],
  ])('%s is %i', (text, expected) => {
    expect(pitchClassOf(parseNote(text))).toBe(expected);
  });
});

describe('areEnharmonic', () => {
  it.each([
    ['C#', 'Db'],
    ['E#', 'F'],
    ['Cb', 'B'],
    ['B#', 'C'],
    ['F##', 'G'],
    ['Bbb', 'A'],
  ])('%s and %s sound the same', (a, b) => {
    expect(areEnharmonic(parseNote(a), parseNote(b))).toBe(true);
  });

  it('tells different sounds apart', () => {
    expect(areEnharmonic(parseNote('C'), parseNote('C#'))).toBe(false);
  });
});
