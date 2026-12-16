import type { AudioEngine } from '../../audio/index.ts';
import type { InstrumentDefinition } from '../../core/instrument/index.ts';
import type { NotationStyle } from '../../core/notation/index.ts';
import type { ExerciseSpec } from '../../lessons/exercise-spec.ts';
import type { Microphone, MidiService } from '../../platform/index.ts';
import { DrillPlayer, type DrillRecords } from './drill-player.tsx';
import { FindNotePlayer } from './find-note-player.tsx';
import { IdentifyPlayer } from './identify-player.tsx';

interface ExercisePlayerProps extends DrillRecords {
  readonly title: string;
  readonly exercise: ExerciseSpec;
  readonly instrument: InstrumentDefinition;
  readonly notation: NotationStyle;
  readonly audio: AudioEngine;
  readonly random: () => number;
  readonly onAnswer: (exerciseType: string, correct: boolean) => void;
  readonly onBack: () => void;
  readonly backText: string;
  /** To answer find-note by playing (US-403). */
  readonly microphone?: Microphone | undefined;
  readonly midi?: MidiService | undefined;
}

/** Plays any exercise of content, from Practice or from a lesson (06-arquitetura §3.6). */
export function ExercisePlayer(allProps: ExercisePlayerProps) {
  const { exercise, onAnswer, bestBpm, onGoodRound, microphone, midi, ...rest } = allProps;
  const props = { ...rest, onAnswer: (correct: boolean) => onAnswer(exercise.type, correct) };
  if (exercise.type === 'find-note') {
    return (
      <FindNotePlayer params={exercise.params} microphone={microphone} midi={midi} {...props} />
    );
  }
  if (exercise.type === 'metronome-drill') {
    const records = { bestBpm, onGoodRound };
    return <DrillPlayer params={exercise.params} {...records} {...props} />;
  }
  return <IdentifyPlayer exercise={exercise} {...props} />;
}
