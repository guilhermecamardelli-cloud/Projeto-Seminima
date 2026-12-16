import { useRef, useState } from 'react';
import {
  problemOf,
  type Progress,
  type ProgressProblem,
  type ProgressRepository,
  type ProgressStart,
} from '../progress/index.ts';

type Change = (progress: Progress) => Progress;

/**
 * The progress on screen, saved at each change. The change is applied again to what is saved,
 * one at a time, so that two open tabs do not erase what the other one did.
 */
export function useProgress(repository: ProgressRepository, start: ProgressStart) {
  const [progress, setProgress] = useState(start.progress);
  const [problem, setProblem] = useState<ProgressProblem | undefined>(start.problem);
  const saving = useRef(Promise.resolve());

  function update(change: Change) {
    setProgress(change);
    saving.current = saving.current
      .then(async () => repository.save(change(await repository.load())))
      .catch((error: unknown) => setProblem(problemOf(error)));
  }

  /** Puts another progress in place of this one, as it is (US-1103). */
  function replace(next: Progress) {
    setProgress(next);
    saving.current = saving.current
      .then(() => repository.save(next))
      .catch((error: unknown) => setProblem(problemOf(error)));
  }

  return { progress, problem, update, replace };
}
