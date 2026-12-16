import { describe, expect, it } from 'vitest';
import { intervalToString } from '../interval/index.ts';
import {
  chromaticNotes,
  InvalidNoteError,
  LETTERS,
  noteToString,
  parseNote,
  parsePitch,
  pitchClassOf,
  pitchToMidi,
  pitchToString,
  ROOT_NOTES,
} from '../pitch/index.ts';
import {
  createScale,
  findInScale,
  relativeScale,
  scaleUpAndDown,
  SCALE_FORMULAS,
  SCALE_TYPES,
  type ScaleType,
} from './scale.ts';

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
  // US-504: the symmetric scales.
  'whole-tone': ['C D E Gb Ab Bb', 'G A B Db Eb F'],
  'diminished-half-whole': ['G Ab Bb B C# D E F', 'C Db Eb E F# G A Bb'],
  'diminished-whole-half': ['C D Eb F Gb Ab A B', 'A B C D Eb F F# G#'],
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

describe('findInScale', () => {
  function find(root: string, type: ScaleType, sound: string): string | undefined {
    const found = findInScale(createScale(parseNote(root), type), parseNote(sound));
    return found && `${noteToString(found.note)} ${intervalToString(found.interval)}`;
  }

  it.each([
    ['F', 'major', 'A#', 'Bb P4'],
    ['F#', 'major', 'F', 'E# M7'],
    ['A', 'blues', 'D#', 'Eb d5'],
    ['A', 'minor-pentatonic', 'A', 'A P1'],
  ] as const)('in %s %s, the sound of %s is %s', (root, type, sound, expected) => {
    expect(find(root, type, sound)).toBe(expected);
  });

  it('gives undefined for a sound outside the scale', () => {
    expect(find('C', 'major', 'C#')).toBeUndefined();
    expect(find('A', 'minor-pentatonic', 'B')).toBeUndefined();
  });

  it('finds as many sounds as the scale has notes, for every usual root', () => {
    for (const root of ROOT_NOTES) {
      for (const type of SCALE_TYPES) {
        const scale = createScale(root, type);
        const found = chromaticNotes().filter((sound) => findInScale(scale, sound));
        expect(found, `${noteToString(root)} ${type}`).toHaveLength(scale.notes.length);
      }
    }
  });
});

describe('relativeScale', () => {
  it.each([
    ['C', 'major', 'A', 'natural-minor'],
    ['E', 'natural-minor', 'G', 'major'],
    ['Eb', 'major-pentatonic', 'C', 'minor-pentatonic'],
    ['F#', 'minor-pentatonic', 'A', 'major-pentatonic'],
  ] as const)('the relative of %s %s is %s %s', (root, type, relativeRoot, relativeType) => {
    expect(relativeScale(createScale(parseNote(root), type))).toEqual(
      createScale(parseNote(relativeRoot), relativeType),
    );
  });

  it.each(['major', 'natural-minor', 'major-pentatonic', 'minor-pentatonic'] as const)(
    'has the same notes, and goes back to the start (%s)',
    (type) => {
      for (const root of ROOT_NOTES) {
        const scale = createScale(root, type);
        const relative = relativeScale(scale)!;
        expect(relative.notes.map(noteToString).sort()).toEqual(
          scale.notes.map(noteToString).sort(),
        );
        expect(relativeScale(relative)).toEqual(scale);
      }
    },
  );

  it('does not exist for the other scales', () => {
    expect(relativeScale(createScale(parseNote('A'), 'harmonic-minor'))).toBeUndefined();
    expect(relativeScale(createScale(parseNote('A'), 'blues'))).toBeUndefined();
  });
});

describe('scaleUpAndDown', () => {
  const play = (root: string, type: ScaleType, lowest: string) =>
    scaleUpAndDown(createScale(parseNote(root), type), parsePitch(lowest))
      .map(pitchToString)
      .join(' ');

  it.each([
    ['C', 'major', 'E2', 'C3 D3 E3 F3 G3 A3 B3 C4 B3 A3 G3 F3 E3 D3 C3'],
    ['A', 'minor-pentatonic', 'E2', 'A2 C3 D3 E3 G3 A3 G3 E3 D3 C3 A2'],
    // Starts at the lowest pitch itself.
    ['E', 'minor-pentatonic', 'E2', 'E2 G2 A2 B2 D3 E3 D3 B2 A2 G2 E2'],
    // The octave follows the letter: B#2 sounds like C3.
    ['G#', 'major', 'E2', 'G#2 A#2 B#2 C#3 D#3 E#3 F##3 G#3 F##3 E#3 D#3 C#3 B#2 A#2 G#2'],
  ] as const)('plays %s %s from %s', (root, type, lowest, expected) => {
    expect(play(root, type, lowest)).toBe(expected);
  });

  it('goes up one octave and comes back the same way, for every scale', () => {
    for (const type of SCALE_TYPES) {
      for (const root of ROOT_NOTES) {
        const midis = scaleUpAndDown(createScale(root, type), parsePitch('E2')).map(pitchToMidi);
        const top = (midis.length - 1) / 2;
        const up = midis.slice(0, top + 1);
        expect(up).toEqual([...up].sort((a, b) => a - b));
        expect(up[top]! - up[0]!).toBe(12);
        expect(up[0]).toBeGreaterThanOrEqual(40);
        expect(up[0]).toBeLessThan(52);
        expect([...midis].reverse()).toEqual(midis);
      }
    }
  });
});
