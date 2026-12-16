import { useEffect, useState } from 'react';
import type { AudioEngine } from '../../audio/index.ts';
import type { FretPosition, InstrumentDefinition } from '../../core/instrument/index.ts';
import { intervalToString, parseInterval } from '../../core/interval/index.ts';
import {
  formatDegree,
  formatInterval,
  formatNote,
  type NotationStyle,
} from '../../core/notation/index.ts';
import type { Note } from '../../core/pitch/index.ts';
import {
  addAnswer,
  earChord,
  earInterval,
  EMPTY_SCORE,
  identifyChord,
  identifyInterval,
  identifyScale,
  type IdentifyExercise,
  type IdentifyQuestion,
} from '../../exercises/index.ts';
import type { ExerciseSpec } from '../../lessons/exercise-spec.ts';
import { Fretboard, type NoteMark } from '../fretboard/fretboard.tsx';
import { t, type StringKey } from '../strings.ts';
import styles from './practice.module.css';

/** The exercises of this player: naming what is shown and heard, or only heard (US-604). */
export type IdentifySpec = Extract<ExerciseSpec, { type: `identify-${string}` | `ear-${string}` }>;
type IdentifyType = IdentifySpec['type'];

const EXERCISES: Readonly<Record<IdentifyType, IdentifyExercise<string>>> = {
  'identify-interval': identifyInterval,
  'identify-scale': identifyScale,
  'identify-chord': identifyChord,
  'ear-interval': earInterval,
  'ear-chord': earChord,
};

/** How each type names its answers, in the user's language. */
const NAME_OF: Readonly<Record<IdentifyType, (name: string) => string>> = {
  'identify-interval': (name) => formatInterval(parseInterval(name)),
  'identify-scale': (name) => t(`scale.${name}` as StringKey),
  'identify-chord': (name) => t(`chord.${name}` as StringKey),
  'ear-interval': (name) => formatInterval(parseInterval(name)),
  'ear-chord': (name) => t(`chord.${name}` as StringKey),
};

/** The time each note of an interval or scale lasts, in seconds. */
const SECONDS_PER_NOTE = 0.45;

interface IdentifyPlayerProps {
  readonly title: string;
  readonly exercise: IdentifySpec;
  readonly instrument: InstrumentDefinition;
  readonly notation: NotationStyle;
  readonly audio: AudioEngine;
  readonly random: () => number;
  readonly onAnswer: (correct: boolean) => void;
  readonly onBack: () => void;
  /** The text of the button that leaves the exercise. */
  readonly backText: string;
}

/** "What chord is this?": the notes on the neck, to hear and to name among four (US-602). */
export function IdentifyPlayer(props: IdentifyPlayerProps) {
  const { title, exercise, instrument, notation, audio, random, onAnswer, onBack, backText } =
    props;
  const engine = EXERCISES[exercise.type];
  const nameOf = NAME_OF[exercise.type];
  const context = { instrument, random };
  const [question, setQuestion] = useState(() => engine.generate(exercise.params, context));
  const [chosen, setChosen] = useState<string>();
  const [score, setScore] = useState(EMPTY_SCORE);
  /** By ear (US-604): the question is the sound, and the neck shows only after the answer. */
  const byEar = exercise.type.startsWith('ear-');

  function listen() {
    if (question.play === 'harmonic') audio.playTogether(question.sound);
    else void audio.playSequence(question.sound, SECONDS_PER_NOTE);
  }

  // By ear, each question plays as it comes: the tap that brought it allows the sound.
  useEffect(() => {
    if (!byEar) return;
    if (question.play === 'harmonic') audio.playTogether(question.sound);
    else void audio.playSequence(question.sound, SECONDS_PER_NOTE);
  }, [audio, byEar, question]);

  function choose(option: string) {
    if (chosen !== undefined) return;
    const { correct: isRight } = engine.check(question, option, context);
    setChosen(option);
    setScore((previous) => addAnswer(previous, isRight));
    onAnswer(isRight);
  }

  function next() {
    setQuestion(engine.generate(exercise.params, context, question));
    setChosen(undefined);
  }

  const answered = chosen !== undefined;
  const correct = chosen === question.answer;
  const solution = answered ? engine.explain(question, context) : undefined;
  const list = (notes: readonly string[]) => notes.join(t('identify.separator'));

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
        {byEar
          ? t('ear.hint')
          : `${t('practice.instrument', { instrument: instrument.name })} ${t('identify.hint')}`}
      </p>
      <div className={styles.question}>
        <p className={styles.prompt}>{t(`${exercise.type}.prompt`)}</p>
        <button type="button" className={styles.listen} onClick={listen}>
          {t('identify.listen')}
        </button>
      </div>

      {(!byEar || answered) && (
        <Fretboard
          instrument={instrument}
          markFor={markFunction(question, answered, notation)}
          centerFret={centerOf(question.shown.map(({ position }) => position))}
          onPlay={(pitch) => audio.playTogether([pitch])}
        />
      )}

      <div role="group" aria-label={t('identify.options')} className={styles.options}>
        {question.options.map((option) => (
          <button
            key={option}
            type="button"
            className={styles.option}
            data-result={resultOf(option, question.answer, chosen)}
            aria-pressed={option === chosen}
            disabled={answered}
            onClick={() => choose(option)}
          >
            {nameOf(option)}
          </button>
        ))}
      </div>

      <div className={styles.feedback} aria-live="polite">
        {solution && (
          <p className={correct ? styles.right : styles.wrong}>
            {t(correct ? 'identify.right' : 'identify.wrong', {
              answer: nameOf(question.answer),
            })}{' '}
            {t('identify.notes', {
              root: formatNote(question.root, notation),
              notes: list(solution.notes.map((note) => formatNote(note, notation))),
              degrees: list(solution.intervals.map(formatDegree)),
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

/** Before the answer, the notes without names, the root marked; after it, with their names. */
function markFunction(
  question: IdentifyQuestion<string>,
  answered: boolean,
  notation: NotationStyle,
) {
  const chordRole = question.play === 'harmonic' ? 'chord' : 'scale';
  return (_note: Note, position: FretPosition): NoteMark | undefined => {
    const shown = question.shown.find(
      (item) => item.position.string === position.string && item.position.fret === position.fret,
    );
    if (shown === undefined) return undefined;
    const isRoot = intervalToString(shown.interval) === 'P1';
    return {
      label: answered ? formatNote(shown.note, notation) : '',
      role: isRoot ? 'root' : chordRole,
    };
  };
}

function resultOf(option: string, answer: string, chosen: string | undefined) {
  if (chosen === undefined) return undefined;
  if (option === answer) return 'right';
  return option === chosen ? 'wrong' : undefined;
}

function centerOf(positions: readonly FretPosition[]): number {
  const frets = positions.map(({ fret }) => fret);
  return (Math.min(...frets) + Math.max(...frets)) / 2;
}
