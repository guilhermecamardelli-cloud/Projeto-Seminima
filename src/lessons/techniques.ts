import { z } from 'zod';
import { NOTE_VALUES } from '../core/rhythm/index.ts';
import { TECHNIQUES, type NoteSequence } from '../core/sequence/index.ts';
import { InvalidContentError } from './errors.ts';

/** One graded exercise of a technique (US-801): a short line, and the tempo to start and reach. */
export interface TechniqueExercise {
  readonly title: string;
  readonly startBpm: number;
  readonly targetBpm: number;
  readonly steps: NoteSequence;
}

/** A technique of the library (US-801), from content/techniques. */
export interface Technique {
  readonly id: string;
  readonly order: number;
  readonly title: string;
  /** Plain text, paragraphs split by an empty line. */
  readonly description: string;
  readonly exercises: readonly TechniqueExercise[];
}

const stepSchema = z.strictObject({
  notes: z.array(
    z.strictObject({ string: z.int().min(1), fret: z.int().nonnegative() }).readonly(),
  ),
  value: z.enum(NOTE_VALUES),
  technique: z.enum(TECHNIQUES).optional(),
});

const techniqueSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be in kebab-case'),
  order: z.int().positive(),
  title: z.string().min(1),
  description: z.string().min(1),
  exercises: z
    .array(
      z
        .strictObject({
          title: z.string().min(1),
          startBpm: z.int().min(30).max(300),
          targetBpm: z.int().min(30).max(300),
          steps: z.array(stepSchema).min(1),
        })
        .refine(({ startBpm, targetBpm }) => startBpm <= targetBpm, {
          message: 'startBpm must not pass targetBpm',
        }),
    )
    .min(1),
});

/** Validates one file of content/techniques; its name must be its id. */
export function parseTechnique(path: string, data: unknown): Technique {
  const result = techniqueSchema.safeParse(data);
  if (!result.success) {
    throw new InvalidContentError(`${path}: ${z.prettifyError(result.error)}`);
  }
  if (!path.endsWith(`/${result.data.id}.json`)) {
    throw new InvalidContentError(`${path}: the file name must match the id "${result.data.id}"`);
  }
  return result.data;
}

/** Every technique in content/techniques, in their order. Adding a file there is enough. */
export function loadTechniques(): readonly Technique[] {
  const files = import.meta.glob<unknown>('../../content/techniques/*.json', {
    eager: true,
    import: 'default',
  });
  return Object.entries(files)
    .map(([path, data]) => parseTechnique(path, data))
    .sort((a, b) => a.order - b.order);
}
