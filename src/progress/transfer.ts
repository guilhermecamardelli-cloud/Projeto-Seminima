import { z } from 'zod';
import { progressSchema, SCHEMA_VERSION, type Progress } from './progress.ts';

/**
 * The progress as a file, to take it from the web app to the desktop app and back (US-1103).
 * The same file on both: the progress document of 06-arquitetura §4.3, inside a small envelope
 * that says what it is.
 */
const FILE_KIND = 'progress';
/**
 * Says which app made the file. It is part of the format, not the app's name: it stays the
 * same if the app is renamed, or older files would stop opening.
 */
const FILE_APP = 'seminima';

/** Why a file could not be imported, for the app to tell the user. */
export type ImportProblem = 'not-progress' | 'unreadable' | 'newer';

export class ImportError extends Error {
  override readonly name = 'ImportError';
  readonly problem: ImportProblem;

  constructor(problem: ImportProblem, message: string) {
    super(message);
    this.problem = problem;
  }
}

const envelopeSchema = z.object({
  app: z.literal(FILE_APP),
  kind: z.literal(FILE_KIND),
  exportedAt: z.string(),
  progress: z.unknown(),
});

/** The progress as the text of the file. `exportedAt` is an ISO date and time. */
export function exportProgress(progress: Progress, exportedAt: string): string {
  return `${JSON.stringify({ app: FILE_APP, kind: FILE_KIND, exportedAt, progress }, null, 2)}\n`;
}

/** Reads a file made by exportProgress, on this or another install. Throws ImportError. */
export function importProgress(bytes: Uint8Array): Progress {
  let data: unknown;
  try {
    data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    throw new ImportError('not-progress', 'Not a JSON file');
  }
  const envelope = envelopeSchema.safeParse(data);
  if (!envelope.success) throw new ImportError('not-progress', 'Not a progress file of this app');
  const version = z.object({ schemaVersion: z.number() }).safeParse(envelope.data.progress);
  if (version.success && version.data.schemaVersion > SCHEMA_VERSION) {
    throw new ImportError('newer', 'Exported by a newer version of the app');
  }
  const progress = progressSchema.safeParse(envelope.data.progress);
  if (!progress.success) throw new ImportError('unreadable', z.prettifyError(progress.error));
  return progress.data;
}

/** What the user compares before replacing one progress with another. */
export interface ProgressSummary {
  readonly lessons: number;
  readonly points: number;
  readonly answers: number;
}

export function summarize(progress: Progress): ProgressSummary {
  const answers = Object.values(progress.exerciseStats).reduce(
    (sum, stats) => sum + stats.attempts,
    0,
  );
  return {
    lessons: progress.completedLessons.length,
    points: progress.score?.total ?? 0,
    answers,
  };
}
