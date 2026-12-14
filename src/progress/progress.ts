import { z } from 'zod';
import { sequencesSchema } from './sequences.ts';
import { countAnswer, countDay, streakSchema } from './streak.ts';

/** Raised only when old data needs a migration. New optional fields do not need one. */
export const SCHEMA_VERSION = 1;

/** For a right answer, or a round of a drill that went well (decision 45). */
export const POINTS_PER_HIT = 10;

const count = z.int().nonnegative();

/** How many days of answers the progress keeps (US-902): enough for the history on screen. */
export const DAYS_KEPT = 90;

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
  /** Damaged, these two start again instead of taking the lessons with them (US-905). */
  streak: streakSchema.optional().catch(undefined),
  score: z.looseObject({ total: count }).optional().catch(undefined),
  /** Answers by local day, such as "2026-12-14", for the last DAYS_KEPT days (US-902). */
  answersByDay: z
    .record(z.string(), z.object({ attempts: count, correct: count }))
    .optional()
    .catch(undefined),
  /** Each new record of a drill, in order, with its day (US-902). */
  bpmHistory: z
    .record(z.string(), z.array(z.object({ day: z.string(), bpm: z.number().positive() })))
    .optional()
    .catch(undefined),
  /** The user's own sequences (US-311); each one is read on its own, in sequences.ts. */
  sequences: sequencesSchema.optional().catch(undefined),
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

/** `today` is the local day, from `localDay`. */
export function completeLesson(progress: Progress, id: string, today: string): Progress {
  if (progress.completedLessons.includes(id)) return progress;
  return {
    ...progress,
    completedLessons: [...progress.completedLessons, id],
    streak: countDay(progress.streak, today),
  };
}

/** A round of a drill is one answer, right when it went well. */
export function recordAnswer(
  progress: Progress,
  exerciseType: string,
  correct: boolean,
  today: string,
): Progress {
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
    answersByDay: countDayAnswer(progress.answersByDay, today, correct),
    streak: countAnswer(progress.streak, today),
    score: {
      ...progress.score,
      total: (progress.score?.total ?? 0) + (correct ? POINTS_PER_HIT : 0),
    },
  };
}

/**
 * Keeps the record of a drill when the round was faster than it. With `today`, the new record
 * also goes into the history of the drill (US-902).
 */
export function recordGoodRound(
  progress: Progress,
  drill: string,
  bpm: number,
  today?: string,
): Progress {
  if (bpm <= (progress.bestBpm?.[drill] ?? 0)) return progress;
  const changed = { ...progress, bestBpm: { ...progress.bestBpm, [drill]: bpm } };
  if (today === undefined) return changed;
  const history = progress.bpmHistory?.[drill] ?? [];
  return {
    ...changed,
    bpmHistory: { ...progress.bpmHistory, [drill]: [...history, { day: today, bpm }] },
  };
}

type AnswersByDay = NonNullable<Progress['answersByDay']>;

function countDayAnswer(
  days: AnswersByDay | undefined,
  today: string,
  correct: boolean,
): AnswersByDay {
  const day = days?.[today] ?? { attempts: 0, correct: 0 };
  const counted = {
    ...days,
    [today]: { attempts: day.attempts + 1, correct: day.correct + (correct ? 1 : 0) },
  };
  // Local days as "YYYY-MM-DD" sort as text.
  const kept = Object.keys(counted).sort().slice(-DAYS_KEPT);
  return Object.fromEntries(kept.map((key) => [key, counted[key]!]));
}

export function changeSettings(progress: Progress, changes: UserSettings): Progress {
  return { ...progress, settings: { ...progress.settings, ...changes } };
}
