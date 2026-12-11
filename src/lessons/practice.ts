import { z } from 'zod';
import { InvalidContentError } from './errors.ts';
import { exerciseSchema, kebabId } from './exercise-spec.ts';

/** The same { type, params } that lessons use (06-arquitetura §4.2 and §4.5). */
const practiceSchema = z.intersection(
  z.object({ id: kebabId, order: z.int().positive(), title: z.string().min(1) }),
  exerciseSchema,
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
