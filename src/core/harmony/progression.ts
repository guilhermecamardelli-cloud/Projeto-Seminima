import { createChord, type Chord, type ChordType } from '../chord/index.ts';
import { pitchAtOrAbove, pitchToMidi, type Note, type Pitch } from '../pitch/index.ts';
import { harmonicField, type KeyQuality } from './field.ts';

/** One chord of a progression (US-404): a degree of the key, as a triad or a seventh chord. */
export interface ProgressionChord {
  /** From 1 (the tonic) to 7. */
  readonly degree: number;
  /** Another type on that root, such as the 7 of every chord of a blues. */
  readonly type?: ChordType | undefined;
}

/**
 * The chords of a progression in a key (US-404): the triads of the harmonic field, or its
 * seventh chords. In a minor key the V is the major one, from harmonic minor (decision 63),
 * as backing tracks play it.
 */
export function progressionChords(
  tonic: Note,
  quality: KeyQuality,
  chords: readonly ProgressionChord[],
  sevenths: boolean,
): readonly Chord[] {
  const field = harmonicField(tonic, quality);
  return chords.map(({ degree, type }) => {
    const borrowed = field.borrowed.find((item) => item.degree === degree && degree === 5);
    const fieldDegree = borrowed ?? field.degrees[degree - 1];
    if (fieldDegree === undefined) throw new RangeError(`No degree ${degree} in a key`);
    const chord = (sevenths ? fieldDegree.seventh : fieldDegree.triad).chord;
    return type === undefined ? chord : createChord(chord.root, type);
  });
}

/** The lowest bass note, E2: the low E string. */
const BASS_FROM_MIDI = 40;
/** The chord sounds in close position from about E3, above the bass. */
const CHORD_FROM_MIDI = 52;

/**
 * What a chord of the backing sounds (US-404): the root in the bass, and the chord in close
 * position above it, from low to high.
 */
export function backingPitches(chord: Chord): {
  readonly bass: Pitch;
  readonly chord: readonly Pitch[];
} {
  const bass = pitchAtOrAbove(chord.root, BASS_FROM_MIDI);
  const pitches: Pitch[] = [];
  let floor = CHORD_FROM_MIDI;
  for (const note of chord.notes) {
    const pitch = pitchAtOrAbove(note, floor);
    pitches.push(pitch);
    floor = pitchToMidi(pitch) + 1;
  }
  return { bass, chord: pitches };
}
