import { EMPTY_PROGRESS, type Progress } from './progress.ts';
import {
  NewerProgressError,
  UnreadableProgressError,
  type ProgressRepository,
} from './repository.ts';

/** Why the progress is not being kept, for the app to tell the user. */
export type ProgressProblem = 'blocked' | 'unreadable' | 'newer';

export interface ProgressStart {
  readonly progress: Progress;
  readonly problem?: ProgressProblem | undefined;
}

/** The progress to open the app with. A problem never stops the app: it starts from nothing. */
export async function startProgress(repository: ProgressRepository): Promise<ProgressStart> {
  try {
    return { progress: await repository.load() };
  } catch (error) {
    return { progress: EMPTY_PROGRESS, problem: problemOf(error) };
  }
}

export function problemOf(error: unknown): ProgressProblem {
  if (error instanceof UnreadableProgressError) return 'unreadable';
  if (error instanceof NewerProgressError) return 'newer';
  return 'blocked';
}
