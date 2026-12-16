import { useState } from 'react';
import type { AudioEngine } from '../../audio/index.ts';
import type { InstrumentDefinition } from '../../core/instrument/index.ts';
import type { NotationStyle } from '../../core/notation/index.ts';
import type { PracticeExercise } from '../../lessons/practice.ts';
import type { Microphone, MidiService } from '../../platform/index.ts';
import { t } from '../strings.ts';
import type { DrillRecords } from './drill-player.tsx';
import { ExercisePlayer } from './exercise-player.tsx';
import styles from './practice.module.css';

interface PracticeViewProps extends DrillRecords {
  readonly exercises: readonly PracticeExercise[];
  readonly instrument: InstrumentDefinition;
  readonly notation: NotationStyle;
  readonly audio: AudioEngine;
  /** Told of each answer, to keep the statistics of the exercise type. */
  readonly onAnswer: (exerciseType: string, correct: boolean) => void;
  /** Math.random in the app; tests give a fixed sequence. */
  readonly random?: (() => number) | undefined;
  /** To answer find-note by playing (US-403). */
  readonly microphone?: Microphone | undefined;
  readonly midi?: MidiService | undefined;
}

/** The Practice tab (decision 28): the list of exercises, or the one being played. */
export function PracticeView(props: PracticeViewProps) {
  const { exercises, instrument, notation, audio, onAnswer, random = Math.random } = props;
  const { bestBpm, onGoodRound, microphone, midi } = props;
  const [chosenId, setChosenId] = useState<string>();
  const chosen = exercises.find(({ id }) => id === chosenId);

  if (chosen) {
    return (
      <ExercisePlayer
        // A new exercise, or the same one again, starts a new session.
        key={chosen.id}
        title={chosen.title}
        exercise={chosen}
        instrument={instrument}
        notation={notation}
        audio={audio}
        random={random}
        onAnswer={onAnswer}
        bestBpm={bestBpm}
        onGoodRound={onGoodRound}
        microphone={microphone}
        midi={midi}
        onBack={() => setChosenId(undefined)}
        backText={t('practice.back')}
      />
    );
  }

  return (
    <section aria-labelledby="practice-title">
      <h2 id="practice-title" className={styles.heading}>
        {t('practice.title')}
      </h2>
      <p className={styles.intro}>{t('practice.intro')}</p>
      <ul className={styles.list}>
        {exercises.map((exercise) => (
          <li key={exercise.id}>
            <button
              type="button"
              className={styles.choice}
              onClick={() => setChosenId(exercise.id)}
            >
              {exercise.title}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
