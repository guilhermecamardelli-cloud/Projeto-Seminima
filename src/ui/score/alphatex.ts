import { pitchAt, type InstrumentDefinition } from '../../core/instrument/index.ts';
import { pitchToString } from '../../core/pitch/index.ts';
import type { NoteValue } from '../../core/rhythm/index.ts';
import type { Technique, WrittenNote } from '../../core/sequence/index.ts';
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

/** alphaTex marks of each technique (US-801): on each note, or on the whole beat. */
const NOTE_MARK: Readonly<Partial<Record<Technique, string>>> = {
  bend: 'b (0 4)',
  vibrato: 'v',
};
/**
 * The step carries the technique that leads to it, but alphaTex writes these on the note it
 * leaves from: the figure before (US-801).
 */
const FROM_MARK: Readonly<Partial<Record<Technique, string>>> = { legato: 'h', slide: 'sl' };
const BEAT_MARK: Readonly<Partial<Record<Technique, string>>> = { down: 'sd', up: 'su' };

function figure(
  written: WrittenNote,
  instrument: InstrumentDefinition,
  leading: string | undefined,
): string {
  const duration = DURATION[written.value];
  if (written.notes.length === 0) return `r.${duration}`;
  // alphaTex numbers the strings as the app does: 1 is the thinnest.
  const notes = written.notes.map((place) => {
    const accidental = ACCIDENTAL[pitchAt(instrument, place).note.accidental];
    const mark = written.technique && NOTE_MARK[written.technique];
    const effects = [
      ...(written.tied ? ['t'] : []),
      ...(accidental ? [`acc ${accidental}`] : []),
      ...(mark ? [mark] : []),
      ...(leading ? [leading] : []),
    ];
    return `${place.fret}.${place.string}${effects.length > 0 ? `{${effects.join(' ')}}` : ''}`;
  });
  const beat = written.technique && BEAT_MARK[written.technique];
  const marks = beat ? `{${beat}}` : '';
  return notes.length === 1
    ? `${notes[0]}.${duration}${marks}`
    : `(${notes.join(' ')}).${duration}${marks}`;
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
  const all = bars.flat();
  const leading = all.map((_, at) => {
    const next = all[at + 1];
    return next?.technique === undefined ? undefined : FROM_MARK[next.technique];
  });
  let at = 0;
  const body = bars
    .map((bar) =>
      bar
        .map((written) => {
          const text = figure(written, instrument, leading[at]);
          at += 1;
          return text;
        })
        .join(' '),
    )
    .join(' |\n');
  return `\\tuning (${tuning})\n\\staff {score tabs}\n\\displaytranspose 12\n.\n${body}`;
}
