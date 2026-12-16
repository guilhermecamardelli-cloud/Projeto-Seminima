import { z } from 'zod';
import { CHORD_TYPES } from '../core/chord/index.ts';
import { intervalSemitones, parseInterval } from '../core/interval/index.ts';
import { parseNote, SEMITONES_PER_OCTAVE, type Note } from '../core/pitch/index.ts';
import { MAX_BPM, MIN_BPM, NOTE_VALUES } from '../core/rhythm/index.ts';
import { SCALE_TYPES } from '../core/scale/index.ts';

/** Ids of content files: lowercase words joined by hyphens, like the file name. */
export const kebabId = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be in kebab-case');

/** A note written in content, like "C#". Becomes a Note when the file is read. */
export const noteName = z.string().transform((text, context): Note => {
  try {
    return parseNote(text);
  } catch {
    context.addIssue({ code: 'custom', message: `"${text}" is not a note` });
    return z.NEVER;
  }
});

/** A part of the neck: from one fret to another, both included. */
export const fretRange = z
  .tuple([z.int().nonnegative(), z.int().nonnegative()])
  .refine(([from, to]) => from <= to, 'the first fret must not be after the last');

const findNoteSchema = z.strictObject({
  type: z.literal('find-note'),
  params: z.strictObject({
    strings: z.array(z.int().positive()).min(1).optional(),
    notes: z.enum(['natural', 'all']),
    maxFret: z.int().positive().optional(),
  }),
});

/** Like "M3": from the minor 2nd up to the octave. */
export const intervalName = z.string().refine((name) => {
  try {
    const semitones = intervalSemitones(parseInterval(name));
    return semitones > 0 && semitones <= SEMITONES_PER_OCTAVE;
  } catch {
    return false;
  }
}, 'must be an interval from m2 to P8, like "M3"');

/** At least four different names: the answer and three wrong options (US-602). */
function pool<Name extends z.ZodType<string>>(name: Name) {
  return z
    .array(name)
    .refine((names) => new Set(names).size === names.length, 'must not repeat a name')
    .refine((names) => names.length >= 4, 'needs at least 4 names');
}

function identifySchema<Type extends string, Name extends z.ZodType<string>>(
  type: Type,
  name: Name,
) {
  return z.strictObject({
    type: z.literal(type),
    params: z.strictObject({
      pool: pool(name),
      roots: z.enum(['natural', 'all']).optional(),
      maxFret: z.int().positive().optional(),
    }),
  });
}

const metronomeDrillSchema = z.strictObject({
  type: z.literal('metronome-drill'),
  params: z.strictObject({
    root: noteName,
    scale: z.enum(SCALE_TYPES),
    value: z.enum(NOTE_VALUES),
    startBpm: z.int().min(MIN_BPM).max(MAX_BPM),
    step: z.int().positive(),
    frets: fretRange.optional(),
  }),
});

/**
 * An exercise as content describes it: its type and the params of that type. The same in
 * content/practice and in the lessons (06-arquitetura §4.2 and §4.5).
 */
export const exerciseSchema = z.discriminatedUnion('type', [
  findNoteSchema,
  identifySchema('identify-interval', intervalName),
  identifySchema('identify-scale', z.enum(SCALE_TYPES)),
  identifySchema('identify-chord', z.enum(CHORD_TYPES)),
  identifySchema('ear-interval', intervalName),
  identifySchema('ear-chord', z.enum(CHORD_TYPES)),
  metronomeDrillSchema,
]);

export type ExerciseSpec = z.infer<typeof exerciseSchema>;
