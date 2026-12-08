import { describe, expect, it } from 'vitest';
import { InvalidPitchError } from './errors.ts';
import { noteToString, parseNote } from './note.ts';
import {
  chromaticNotes,
  isSameSound,
  midiToPitch,
  parsePitch,
  pitchAtOrAbove,
  pitchToFrequency,
  pitchToMidi,
  pitchToString,
  respellForRoot,
  ROOT_NOTES,
} from './pitch.ts';

const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const OCTAVES = [0, 1, 2, 3, 4, 5, 6, 7, 8];
const C0_MIDI = 12;

describe('pitch and MIDI number', () => {
  it.each([
    ['E2', 40],
    ['C4', 60],
    ['A4', 69],
    ['C-1', 0],
    ['G9', 127],
  ])('%s is MIDI %i', (text, midi) => {
    expect(pitchToMidi(parsePitch(text))).toBe(midi);
  });

  // US-101: the 12 notes in octaves 0 to 8, both ways and in both spellings.
  describe.each(OCTAVES)('octave %i', (octave) => {
    it.each(SHARP_NAMES.map((sharp, index) => ({ sharp, flat: FLAT_NAMES[index], index })))(
      'converts $sharp / $flat',
      ({ sharp, flat, index }) => {
        const midi = C0_MIDI + octave * 12 + index;
        expect(pitchToMidi(parsePitch(`${sharp}${octave}`))).toBe(midi);
        expect(pitchToMidi(parsePitch(`${flat}${octave}`))).toBe(midi);
        expect(pitchToString(midiToPitch(midi))).toBe(`${sharp}${octave}`);
        expect(pitchToString(midiToPitch(midi, 'flats'))).toBe(`${flat}${octave}`);
      },
    );
  });

  it.each([-1, 128, 60.5, Number.NaN])('rejects MIDI %d', (midi) => {
    expect(() => midiToPitch(midi)).toThrow(InvalidPitchError);
  });
});

describe('enharmonic pitches', () => {
  it.each([
    ['C#4', 'Db4'],
    ['B#3', 'C4'],
    ['Cb4', 'B3'],
    ['E#2', 'F2'],
  ])('%s and %s are the same sound', (a, b) => {
    expect(isSameSound(parsePitch(a), parsePitch(b))).toBe(true);
  });

  it('keeps the spelling it was given', () => {
    expect(pitchToString(parsePitch('Db4'))).toBe('Db4');
  });

  it('does not confuse the same note in different octaves', () => {
    expect(isSameSound(parsePitch('C4'), parsePitch('C5'))).toBe(false);
  });
});

describe('parsePitch', () => {
  it.each(['', 'C', '4', 'H2', 'C#b4', 'C4.5', 'Cb-1', 'G#9'])('rejects "%s"', (text) => {
    expect(() => parsePitch(text)).toThrow(InvalidPitchError);
  });
});

describe('pitchToFrequency', () => {
  it('uses A4 = 440 Hz as reference', () => {
    expect(pitchToFrequency(parsePitch('A4'))).toBe(440);
  });

  it.each([
    ['A3', 220],
    ['E2', 82.41],
    ['C4', 261.63],
    ['E4', 329.63],
  ])('%s is about %d Hz', (text, hertz) => {
    expect(pitchToFrequency(parsePitch(text))).toBeCloseTo(hertz, 2);
  });
});

describe('chromaticNotes', () => {
  it('lists the 12 notes from C, in sharps or in flats', () => {
    expect(chromaticNotes().map(noteToString)).toEqual(SHARP_NAMES);
    expect(chromaticNotes('flats').map(noteToString)).toEqual(FLAT_NAMES);
  });
});

describe('ROOT_NOTES', () => {
  it('has the naturals and both spellings of the black keys', () => {
    expect(ROOT_NOTES.map(noteToString).join(' ')).toBe(
      'C C# Db D D# Eb E F F# Gb G G# Ab A A# Bb B',
    );
  });
});

describe('respellForRoot', () => {
  it.each([
    ['A#', 'Bb', 'Bb'],
    ['Bb', 'C', 'A#'],
    ['Db', 'F#', 'C#'],
    ['E#', 'Db', 'F'],
  ])('%s with root %s is %s', (note, root, expected) => {
    expect(noteToString(respellForRoot(parseNote(note), parseNote(root)))).toBe(expected);
  });
});

describe('pitchAtOrAbove', () => {
  it.each([
    ['E', 40, 'E2'],
    ['E', 41, 'E3'],
    ['D#', 40, 'D#3'],
    ['C', 60, 'C4'],
    ['B#', 60, 'B#3'],
    ['Cb', 59, 'Cb4'],
  ])('the lowest %s from MIDI %i is %s', (note, midi, expected) => {
    expect(pitchToString(pitchAtOrAbove(parseNote(note), midi))).toBe(expected);
  });

  it('rejects a pitch above the MIDI range', () => {
    expect(() => pitchAtOrAbove(parseNote('G#'), 127)).toThrow(InvalidPitchError);
  });
});
