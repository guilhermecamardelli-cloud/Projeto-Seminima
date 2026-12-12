import { z } from 'zod';

/** Raised only when old data needs a migration. New optional fields do not need one. */
export const SCHEMA_VERSION = 1;

const count = z.int().nonnegative();

/**
 * Only what the user chose: a missing field means the default of the app. A value that this
 * version does not know falls back to the default too, instead of losing the whole progress.
 */
const settingsSchema = z.looseObject({
  notationStyle: z.enum(['letters', 'solfege']).optional().catch(undefined),
  instrumentId: z.string().optional().catch(undefined),
  volume: z.number().min(0).max(1).optional().catch(undefined),
  theme: z.enum(['measure', 'wood']).optional().catch(undefined),
});

/** The document of 06-arquitetura §4.3. Loose, to keep the fields that a later version adds. */
export const progressSchema = z.looseObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  completedLessons: z.array(z.string()).readonly(),
  /** By exercise type, such as "find-note". */
  exerciseStats: z.record(z.string(), z.object({ attempts: count, correct: count })),
  /** The fastest round that went well, by drill, such as "C-major-eighth" (US-603). */
  bestBpm: z.record(z.string(), z.number().positive()).optional(),
  settings: settingsSchema,
});

export type Progress = Readonly<z.infer<typeof progressSchema>>;
export type UserSettings = Readonly<z.infer<typeof settingsSchema>>;

export const EMPTY_PROGRESS: Progress = {
  schemaVersion: SCHEMA_VERSION,
  completedLessons: [],
  exerciseStats: {},
  settings: {},
};

export function completeLesson(progress: Progress, id: string): Progress {
  if (progress.completedLessons.includes(id)) return progress;
  return { ...progress, completedLessons: [...progress.completedLessons, id] };
}

export function recordAnswer(progress: Progress, exerciseType: string, correct: boolean): Progress {
  const stats = progress.exerciseStats[exerciseType] ?? { attempts: 0, correct: 0 };
  return {
    ...progress,
    exerciseStats: {
      ...progress.exerciseStats,
      [exerciseType]: {
        attempts: stats.attempts + 1,
        correct: stats.correct + (correct ? 1 : 0),
      },
    },
  };
}

/** Keeps the record of a drill when the round was faster than it. */
export function recordGoodRound(progress: Progress, drill: string, bpm: number): Progress {
  if (bpm <= (progress.bestBpm?.[drill] ?? 0)) return progress;
  return { ...progress, bestBpm: { ...progress.bestBpm, [drill]: bpm } };
}

export function changeSettings(progress: Progress, changes: UserSettings): Progress {
  return { ...progress, settings: { ...progress.settings, ...changes } };
}
