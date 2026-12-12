import type { AudioEngine } from '../../audio/index.ts';
import type { InstrumentDefinition } from '../../core/instrument/index.ts';
import type { NotationStyle } from '../../core/notation/index.ts';
import type { ExerciseSpec } from '../../lessons/exercise-spec.ts';
import { FindNotePlayer } from './find-note-player.tsx';
import { IdentifyPlayer } from './identify-player.tsx';

interface ExercisePlayerProps {
  readonly title: string;
  readonly exercise: ExerciseSpec;
  readonly instrument: InstrumentDefinition;
  readonly notation: NotationStyle;
  readonly audio: AudioEngine;
  readonly random: () => number;
  readonly onAnswer: (exerciseType: string, correct: boolean) => void;
  readonly onBack: () => void;
  readonly backText: string;
}

/** Plays any exercise of content, from Practice or from a lesson (06-arquitetura §3.6). */
export function ExercisePlayer({ exercise, onAnswer, ...rest }: ExercisePlayerProps) {
  const props = { ...rest, onAnswer: (correct: boolean) => onAnswer(exercise.type, correct) };
  if (exercise.type === 'find-note') return <FindNotePlayer params={exercise.params} {...props} />;
  return <IdentifyPlayer exercise={exercise} {...props} />;
}
