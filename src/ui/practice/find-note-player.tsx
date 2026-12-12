import { useState } from 'react';
import type { AudioEngine } from '../../audio/index.ts';
import type { FretPosition, InstrumentDefinition } from '../../core/instrument/index.ts';
import { formatNote, type NotationStyle } from '../../core/notation/index.ts';
import {
  addAnswer,
  EMPTY_SCORE,
  findNote,
  type FindNoteParams,
  type FindNoteQuestion,
  type FindNoteResult,
} from '../../exercises/index.ts';
import { Fretboard, type NoteMark } from '../fretboard/fretboard.tsx';
import { t } from '../strings.ts';
import styles from './practice.module.css';

interface FindNotePlayerProps {
  readonly title: string;
  readonly params: FindNoteParams;
  readonly instrument: InstrumentDefinition;
  readonly notation: NotationStyle;
  readonly audio: AudioEngine;
  readonly random: () => number;
  readonly onAnswer: (correct: boolean) => void;
  readonly onBack: () => void;
  /** The text of the button that leaves the exercise. */
  readonly backText: string;
}

interface Answered {
  readonly position: FretPosition;
  readonly result: FindNoteResult;
}

/** "Touch the A on string 3": the user answers on the neck and hears the note (US-601). */
export function FindNotePlayer(props: FindNotePlayerProps) {
  const { title, params, instrument, notation, audio, random, onAnswer, onBack, backText } = props;
  const context = { instrument, random };
  const [question, setQuestion] = useState(() => findNote.generate(params, context));
  const [answered, setAnswered] = useState<Answered>();
  const [score, setScore] = useState(EMPTY_SCORE);

  function answer(position: FretPosition) {
    if (answered) return;
    const result = findNote.check(question, position, context);
    setAnswered({ position, result });
    setScore((previous) => addAnswer(previous, result.correct));
    onAnswer(result.correct);
  }

  function next() {
    setQuestion(findNote.generate(params, context, question));
    setAnswered(undefined);
  }

  const note = formatNote(question.note, notation);
  const solution = answered && findNote.explain(question, context);

  return (
    <section aria-labelledby="exercise-title">
      <div className={styles.top}>
        <h2 id="exercise-title" className={styles.heading}>
          {title}
        </h2>
        <p className={styles.score} aria-live="polite">
          {t('practice.score', { ...score })}
        </p>
      </div>
      <p className={styles.instrument}>
        {t('practice.instrument', { instrument: instrument.name })}
      </p>
      <p className={styles.prompt}>{t('findNote.prompt', { note, string: question.string })}</p>

      <Fretboard
        instrument={instrument}
        markFor={markFunction(question, answered, solution?.positions ?? [], notation)}
        centerFret={question.maxFret / 2}
        onPlay={(pitch, position) => {
          audio.playTogether([pitch]);
          answer(position);
        }}
      />

      <div className={styles.feedback} aria-live="polite">
        {answered && solution && (
          <p className={answered.result.correct ? styles.right : styles.wrong}>
            {answered.result.correct
              ? t('findNote.right')
              : t('findNote.wrong', { played: formatNote(answered.result.played, notation) })}{' '}
            {t('findNote.where', {
              note,
              string: question.string,
              places: placesText(solution.positions),
            })}
          </p>
        )}
      </div>

      <div className={styles.actions}>
        <button type="button" className={styles.next} disabled={!answered} onClick={next}>
          {t('practice.next')}
        </button>
        <button type="button" className={styles.back} onClick={onBack}>
          {backText}
        </button>
      </div>
    </section>
  );
}

/**
 * Before the answer: empty spots on the string asked about, nothing else. After it: the right
 * places, with the name, and the wrong one, with the note it was.
 */
function markFunction(
  question: FindNoteQuestion,
  answered: Answered | undefined,
  solution: readonly FretPosition[],
  notation: NotationStyle,
) {
  return (_note: unknown, position: FretPosition): NoteMark | undefined => {
    if (position.string !== question.string || position.fret > question.maxFret) return undefined;
    if (answered === undefined) return { label: '', role: 'plain' };
    if (solution.some((right) => right.fret === position.fret)) {
      return { label: formatNote(question.note, notation), role: 'root' };
    }
    if (answered.position.fret === position.fret) {
      return { label: formatNote(answered.result.played, notation), role: 'plain' };
    }
    return { label: '', role: 'plain' };
  };
}

function placesText(positions: readonly FretPosition[]): string {
  return positions
    .map(({ fret }) => (fret === 0 ? t('findNote.open') : t('findNote.fret', { fret })))
    .join(t('findNote.and'));
}
