import type { InstrumentDefinition } from '../instrument/index.ts';
import {
  noteToString,
  parseNote,
  pitchClassOf,
  SEMITONES_PER_OCTAVE,
  type Note,
} from '../pitch/index.ts';
import { voicingProblem, type ChordVoicing } from './voicing.ts';

/** The five forms of the CAGED system, named after the open chords they come from. */
export const CAGED_FORMS = ['C', 'A', 'G', 'E', 'D'] as const;
export type CagedForm = (typeof CAGED_FORMS)[number];

export interface CagedVoicing {
  readonly form: CagedForm;
  readonly voicing: ChordVoicing;
  readonly firstFret: number;
  readonly lastFret: number;
}

/**
 * A voicing moved up the neck to play the same chord type on another root (US-304): every fret
 * goes up by the same distance, and the nut becomes a barre. The fingers are not kept.
 */
export function moveVoicing(voicing: ChordVoicing, root: Note): ChordVoicing {
  const distance =
    (pitchClassOf(root) - pitchClassOf(voicing.chord.root) + SEMITONES_PER_OCTAVE) %
    SEMITONES_PER_OCTAVE;
  return {
    id: `${voicing.id}-on-${noteToString(root).toLowerCase().replace('#', 'sharp')}`,
    chord: { root, type: voicing.chord.type },
    instruments: voicing.instruments,
    frets: voicing.frets.map((fret) => (fret === null ? null : fret + distance)),
    fingers: voicing.frets.map(() => null),
  };
}

/** The chord types the CAGED system covers: major (US-304) and minor (US-313). */
export const CAGED_CHORD_TYPES = ['major', 'minor'] as const;
export type CagedChordType = (typeof CAGED_CHORD_TYPES)[number];

export function isCagedChordType(type: string): type is CagedChordType {
  return (CAGED_CHORD_TYPES as readonly string[]).includes(type);
}

/**
 * The CAGED system for a major or minor chord (US-304, US-313, decision 75): the open voicings
 * of C, A, G, E and D of that type, moved to the root, in order up the neck. A form is left out
 * when the instrument has no open voicing for it or the moved form does not fit.
 */
export function cagedVoicings(
  voicings: readonly ChordVoicing[],
  instrument: InstrumentDefinition,
  root: Note,
  type: CagedChordType = 'major',
): readonly CagedVoicing[] {
  return CAGED_FORMS.flatMap((form) => {
    const open = voicings.find(
      ({ chord, frets, instruments }) =>
        chord.type === type &&
        noteToString(chord.root) === noteToString(parseNote(form)) &&
        instruments.includes(instrument.id) &&
        frets.some((fret) => fret === 0),
    );
    if (open === undefined) return [];
    const voicing = moveVoicing(open, root);
    if (voicingProblem(instrument, voicing) !== undefined) return [];
    const frets = voicing.frets.filter((fret) => fret !== null);
    return [{ form, voicing, firstFret: Math.min(...frets), lastFret: Math.max(...frets) }];
  }).sort((a, b) => a.firstFret - b.firstFret);
}
