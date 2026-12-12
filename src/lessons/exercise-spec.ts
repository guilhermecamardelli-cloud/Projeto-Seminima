import { z } from 'zod';
import { CHORD_TYPES } from '../core/chord/index.ts';
import { intervalSemitones, parseInterval } from '../core/interval/index.ts';
import { SEMITONES_PER_OCTAVE } from '../core/pitch/index.ts';
import { SCALE_TYPES } from '../core/scale/index.ts';

/** Ids of content files: lowercase words joined by hyphens, like the file name. */
export const kebabId = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be in kebab-case');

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

/**
 * An exercise as content describes it: its type and the params of that type. The same in
 * content/practice and in the lessons (06-arquitetura §4.2 and §4.5).
 */
export const exerciseSchema = z.discriminatedUnion('type', [
  findNoteSchema,
  identifySchema('identify-interval', intervalName),
  identifySchema('identify-scale', z.enum(SCALE_TYPES)),
  identifySchema('identify-chord', z.enum(CHORD_TYPES)),
]);

export type ExerciseSpec = z.infer<typeof exerciseSchema>;
