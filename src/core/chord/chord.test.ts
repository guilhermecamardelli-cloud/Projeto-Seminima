import { describe, expect, it } from 'vitest';
import { InvalidNoteError, noteToString, parseNote, pitchClassOf } from '../pitch/index.ts';
import { intervalToString } from '../interval/index.ts';
import { CHORD_FORMULAS, CHORD_TYPES, createChord, findInChord, type ChordType } from './chord.ts';

function notesOf(root: string, type: ChordType): string {
  return createChord(parseNote(root), type).notes.map(noteToString).join(' ');
}

// US-104: each chord type in 5 roots. The first note of each line is the root.
const EXPECTED_CHORDS: Readonly<Record<ChordType, readonly string[]>> = {
  major: ['C E G', 'G B D', 'F# A# C#', 'Bb D F', 'Ab C Eb'],
  minor: ['A C E', 'E G B', 'C# E G#', 'F Ab C', 'Bb Db F'],
  diminished: ['B D F', 'F# A C', 'C Eb Gb', 'G# B D', 'Eb Gb Bbb'],
  augmented: ['C E G#', 'F A C#', 'G B D#', 'Eb G B', 'B D# F##'],
  '7': ['G B D F', 'E G# B D', 'C E G Bb', 'F# A# C# E', 'Bb D F Ab'],
  maj7: ['C E G B', 'F A C E', 'D F# A C#', 'Eb G Bb D', 'B D# F# A#'],
  m7: ['A C E G', 'D F A C', 'F# A C# E', 'C Eb G Bb', 'G Bb D F'],
  m7b5: ['B D F A', 'F# A C E', 'C Eb Gb Bb', 'E G Bb D', 'C# E G B'],
  dim7: ['G# B D F', 'B D F Ab', 'C# E G Bb', 'C Eb Gb Bbb', 'F# A C Eb'],
};

const COMMON_ROOTS = 'C C# Db D D# Eb E F F# Gb G G# Ab A A# Bb B'.split(' ');

describe.each(CHORD_TYPES)('%s chord', (type) => {
  it.each(EXPECTED_CHORDS[type])('%s', (expected) => {
    const [root = ''] = expected.split(' ');
    expect(notesOf(root, type)).toBe(expected);
  });

  it.each(COMMON_ROOTS)('has distinct sounds, one per formula interval, from %s', (root) => {
    const { notes } = createChord(parseNote(root), type);
    expect(notes).toHaveLength(CHORD_FORMULAS[type].length);
    expect(new Set(notes.map(pitchClassOf)).size).toBe(notes.length);
  });
});

describe('createChord', () => {
  it('keeps the root and the type', () => {
    const root = parseNote('A');
    expect(createChord(root, 'm7')).toMatchObject({ root, type: 'm7' });
  });

  it('rejects roots whose chord needs more than a double accidental', () => {
    expect(() => notesOf('B#', 'augmented')).toThrow(InvalidNoteError);
  });
});

describe('findInChord', () => {
  const fMinor = createChord(parseNote('F'), 'minor');

  it('finds a sound with the spelling of the chord, and its interval', () => {
    const found = findInChord(fMinor, parseNote('G#'));
    expect(found && [noteToString(found.note), intervalToString(found.interval)]).toEqual([
      'Ab',
      'm3',
    ]);
  });

  it('gives undefined for a sound outside the chord', () => {
    expect(findInChord(fMinor, parseNote('A'))).toBeUndefined();
  });
});
