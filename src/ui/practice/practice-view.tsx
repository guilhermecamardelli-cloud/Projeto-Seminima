import { useState } from 'react';
import type { AudioEngine } from '../../audio/index.ts';
import type { InstrumentDefinition } from '../../core/instrument/index.ts';
import type { NotationStyle } from '../../core/notation/index.ts';
import type { PracticeExercise } from '../../lessons/practice.ts';
import { t } from '../strings.ts';
import { FindNotePlayer } from './find-note-player.tsx';
import { IdentifyPlayer } from './identify-player.tsx';
import styles from './practice.module.css';

interface PracticeViewProps {
  readonly exercises: readonly PracticeExercise[];
  readonly instrument: InstrumentDefinition;
  readonly notation: NotationStyle;
  readonly audio: AudioEngine;
  /** Math.random in the app; tests give a fixed sequence. */
  readonly random?: (() => number) | undefined;
}

/** The Practice tab (decision 28): the list of exercises, or the one being played. */
export function PracticeView(props: PracticeViewProps) {
  const { exercises, instrument, notation, audio, random = Math.random } = props;
  const [chosenId, setChosenId] = useState<string>();
  const chosen = exercises.find(({ id }) => id === chosenId);

  if (chosen?.type === 'find-note') {
    return (
      <FindNotePlayer
        // A new exercise, or the same one again, starts a new session.
        key={chosen.id}
        title={chosen.title}
        params={chosen.params}
        instrument={instrument}
        notation={notation}
        audio={audio}
        random={random}
        onBack={() => setChosenId(undefined)}
      />
    );
  }

  if (chosen) {
    return (
      <IdentifyPlayer
        key={chosen.id}
        exercise={chosen}
        instrument={instrument}
        notation={notation}
        audio={audio}
        random={random}
        onBack={() => setChosenId(undefined)}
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
