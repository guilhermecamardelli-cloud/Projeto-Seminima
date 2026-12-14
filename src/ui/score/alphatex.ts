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

function figure(written: WrittenNote): string {
  const duration = DURATION[written.value];
  if (written.notes.length === 0) return `r.${duration}`;
  // alphaTex numbers the strings as the app does: 1 is the thinnest.
  const notes = written.notes.map(
    ({ string, fret }) => `${fret}.${string}${written.tied ? '{t}' : ''}`,
  );
  return notes.length === 1 ? `${notes[0]}.${duration}` : `(${notes.join(' ')}).${duration}`;
}

/**
 * The score in alphaTex, alphaTab's text format: the tuning of the instrument, tablature only,
 * and the bars in order. Every figure is one beat, in the order of the bars.
 */
export function tablatureTex({ instrument, bars }: TablatureScore): string {
  const tuning = [...instrument.strings]
    .sort((a, b) => a.index - b.index)
    .map((s) => pitchToString(s.open))
    .join(' ');
  const body = bars.map((bar) => bar.map(figure).join(' ')).join(' |\n');
  return `\\tuning (${tuning})\n\\staff {tabs}\n.\n${body}`;
}
