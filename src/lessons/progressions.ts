import { z } from 'zod';
import { CHORD_TYPES } from '../core/chord/index.ts';
import type { KeyQuality, ProgressionChord } from '../core/harmony/index.ts';
import { InvalidContentError } from './errors.ts';

/** A progression to play along with (US-404), from content/progressions. */
export interface Progression {
  readonly id: string;
  readonly order: number;
  readonly title: string;
  readonly quality: KeyQuality;
  /** Seventh chords of the field in place of the triads. */
  readonly sevenths: boolean;
  /** One measure each. */
  readonly chords: readonly ProgressionChord[];
}

const progressionSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be in kebab-case'),
  order: z.int().positive(),
  title: z.string().min(1),
  quality: z.enum(['major', 'minor']),
  sevenths: z.boolean(),
  chords: z
    .array(z.strictObject({ degree: z.int().min(1).max(7), type: z.enum(CHORD_TYPES).optional() }))
    .min(1)
    .max(32),
});

/** Validates one file of content/progressions; its name must be its id. */
export function parseProgression(path: string, data: unknown): Progression {
  const result = progressionSchema.safeParse(data);
  if (!result.success) {
    throw new InvalidContentError(`${path}: ${z.prettifyError(result.error)}`);
  }
  if (!path.endsWith(`/${result.data.id}.json`)) {
    throw new InvalidContentError(`${path}: the file name must match the id "${result.data.id}"`);
  }
  return result.data;
}

/** Every progression in content/progressions, in their order. Adding a file there is enough. */
export function loadProgressions(): readonly Progression[] {
  const files = import.meta.glob<unknown>('../../content/progressions/*.json', {
    eager: true,
    import: 'default',
  });
  return Object.entries(files)
    .map(([path, data]) => parseProgression(path, data))
    .sort((a, b) => a.order - b.order);
}
