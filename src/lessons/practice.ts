import { z } from 'zod';
import { CHORD_TYPES } from '../core/chord/index.ts';
import { intervalSemitones, parseInterval } from '../core/interval/index.ts';
import { SEMITONES_PER_OCTAVE } from '../core/pitch/index.ts';
import { SCALE_TYPES } from '../core/scale/index.ts';
import { InvalidContentError } from './errors.ts';

const findNoteSchema = z.strictObject({
  type: z.literal('find-note'),
  params: z.strictObject({
    strings: z.array(z.int().positive()).min(1).optional(),
    notes: z.enum(['natural', 'all']),
    maxFret: z.int().positive().optional(),
  }),
});

/** Like "M3": from the minor 2nd up to the octave. */
const intervalName = z.string().refine((name) => {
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

/** The same { type, params } that lessons will use (06-arquitetura §4.2 and §4.5). */
const practiceSchema = z.intersection(
  z.object({
    id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be in kebab-case'),
    order: z.int().positive(),
    title: z.string().min(1),
  }),
  z.discriminatedUnion('type', [
    findNoteSchema,
    identifySchema('identify-interval', intervalName),
    identifySchema('identify-scale', z.enum(SCALE_TYPES)),
    identifySchema('identify-chord', z.enum(CHORD_TYPES)),
  ]),
);

/** An exercise of the Practice tab (decision 28), until lessons exist. */
export type PracticeExercise = z.infer<typeof practiceSchema>;

export function parsePracticeExercise(path: string, data: unknown): PracticeExercise {
  const result = practiceSchema.safeParse(data);
  if (!result.success) {
    throw new InvalidContentError(`${path}: ${z.prettifyError(result.error)}`);
  }
  if (!path.endsWith(`/${result.data.id}.json`)) {
    throw new InvalidContentError(`${path}: the file name must match the id "${result.data.id}"`);
  }
  return result.data;
}

/** Every exercise in content/practice, in their order. Adding a file there is enough. */
export function loadPracticeExercises(): readonly PracticeExercise[] {
  const files = import.meta.glob<unknown>('../../content/practice/*.json', {
    eager: true,
    import: 'default',
  });
  return Object.entries(files)
    .map(([path, data]) => parsePracticeExercise(path, data))
    .sort((a, b) => a.order - b.order);
}
