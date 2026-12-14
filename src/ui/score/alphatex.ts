import { pitchAt, type InstrumentDefinition } from '../../core/instrument/index.ts';
import { pitchToString } from '../../core/pitch/index.ts';
import type { NoteValue } from '../../core/rhythm/index.ts';
import type { WrittenNote } from '../../core/sequence/index.ts';
import type { TablatureScore } from './score-renderer.ts';

const DURATION: Readonly<Record<NoteValue, number>> = {
  whole: 1,
  half: 2,
  quarter: 4,
  eighth: 8,
  sixteenth: 16,
};

/** The staff spells the notes as the neck does (US-702): sharps and flats as the core gives them. */
const ACCIDENTAL: Readonly<Record<number, string>> = {
  [-2]: 'forcedoubleflat',
  [-1]: 'forceflat',
  1: 'forcesharp',
  2: 'forcedoublesharp',
};

function figure(written: WrittenNote, instrument: InstrumentDefinition): string {
  const duration = DURATION[written.value];
  if (written.notes.length === 0) return `r.${duration}`;
  // alphaTex numbers the strings as the app does: 1 is the thinnest.
  const notes = written.notes.map((place) => {
    const accidental = ACCIDENTAL[pitchAt(instrument, place).note.accidental];
    const effects = [...(written.tied ? ['t'] : []), ...(accidental ? [`acc ${accidental}`] : [])];
    return `${place.fret}.${place.string}${effects.length > 0 ? `{${effects.join(' ')}}` : ''}`;
  });
  return notes.length === 1 ? `${notes[0]}.${duration}` : `(${notes.join(' ')}).${duration}`;
}

/**
 * The score in alphaTex, alphaTab's text format: the tuning of the instrument, the staff in the
 * treble clef written an octave above the sound, as guitars are (US-702), the tablature under
 * it, and the bars in order. Every figure is one beat, in the order of the bars.
 */
export function scoreTex({ instrument, bars }: TablatureScore): string {
  const tuning = [...instrument.strings]
    .sort((a, b) => a.index - b.index)
    .map((s) => pitchToString(s.open))
    .join(' ');
  const body = bars
    .map((bar) => bar.map((written) => figure(written, instrument)).join(' '))
    .join(' |\n');
  return `\\tuning (${tuning})\n\\staff {score tabs}\n\\displaytranspose 12\n.\n${body}`;
}
