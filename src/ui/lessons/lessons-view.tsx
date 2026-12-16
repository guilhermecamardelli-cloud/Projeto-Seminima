import { useState } from 'react';
import type { AudioEngine } from '../../audio/index.ts';
import type { Microphone, MidiService } from '../../platform/index.ts';
import type { ChordVoicing } from '../../core/fretboard/index.ts';
import type { InstrumentDefinition } from '../../core/instrument/index.ts';
import type { NotationStyle } from '../../core/notation/index.ts';
import { LEVELS, type Curriculum, type Lesson } from '../../lessons/lessons.ts';
import type { DrillRecords } from '../practice/drill-player.tsx';
import { ExercisePlayer } from '../practice/exercise-player.tsx';
import { t } from '../strings.ts';
import { LessonText } from './lesson-text.tsx';
import { LessonVisual } from './lesson-visual.tsx';
import styles from './lessons.module.css';

interface LessonsViewProps extends DrillRecords {
  readonly curriculum: Curriculum;
  /** Ids of the lessons concluded. Kept and saved by the App. */
  readonly completed: ReadonlySet<string>;
  readonly onComplete: (id: string) => void;
  readonly onAnswer: (exerciseType: string, correct: boolean) => void;
  readonly instrument: InstrumentDefinition;
  readonly voicings: readonly ChordVoicing[];
  readonly notation: NotationStyle;
  readonly audio: AudioEngine;
  /** To answer find-note by playing (US-403). */
  readonly microphone?: Microphone | undefined;
  /** To answer find-note on a MIDI keyboard (US-1105). */
  readonly midi?: MidiService | undefined;
  /** The instrument chosen, when the lessons show on another one (US-205). */
  readonly standInFor?: string | undefined;
  /** Math.random in the app; tests give a fixed sequence. */
  readonly random?: (() => number) | undefined;
}

/** The Lessons tab (US-501): the curriculum in order, a lesson, or one of its exercises. */
export function LessonsView(props: LessonsViewProps) {
  const {
    curriculum,
    completed,
    onComplete,
    onAnswer,
    standInFor,
    random = Math.random,
    ...shared
  } = props;
  const [lessonId, setLessonId] = useState<string>();
  const [exerciseIndex, setExerciseIndex] = useState<number>();
  const index = curriculum.lessons.findIndex(({ id }) => id === lessonId);
  const lesson = curriculum.lessons[index];

  function open(id: string | undefined) {
    setLessonId(id);
    setExerciseIndex(undefined);
  }

  const exercise = exerciseIndex === undefined ? undefined : lesson?.exercises[exerciseIndex];
  if (lesson && exercise) {
    return (
      <ExercisePlayer
        key={`${lesson.id}-${exerciseIndex}`}
        title={exercise.title}
        exercise={exercise}
        random={random}
        onAnswer={onAnswer}
        onBack={() => setExerciseIndex(undefined)}
        backText={t('lesson.backToLesson')}
        {...shared}
      />
    );
  }

  if (lesson) {
    const next = curriculum.lessons[index + 1];
    const missing = missingBefore(lesson, curriculum, completed);
    return (
      <article aria-labelledby="lesson-title" className={styles.lesson}>
        <h2 id="lesson-title" className={styles.heading}>
          {lesson.title}
        </h2>
        <p className={styles.goal}>{t('lesson.goal', { goal: lesson.goal })}</p>
        {missing.length > 0 && (
          <p className={styles.suggested}>
            {t('lesson.suggested', { lessons: missing.map(({ title }) => title).join(', ') })}
          </p>
        )}
        <LessonText blocks={lesson.text} notation={shared.notation} />
        {lesson.visualization && (
          <LessonVisual key={lesson.id} visualization={lesson.visualization} {...shared} />
        )}

        {lesson.exercises.length > 0 && (
          <section aria-labelledby="lesson-exercises" className={styles.exercises}>
            <h3 id="lesson-exercises">{t('lesson.exercises')}</h3>
            <ul className={styles.choices}>
              {lesson.exercises.map((item, itemIndex) => (
                <li key={itemIndex}>
                  <button
                    type="button"
                    className={styles.choice}
                    onClick={() => setExerciseIndex(itemIndex)}
                  >
                    {item.title}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className={styles.actions}>
          {completed.has(lesson.id) ? (
            <p className={styles.completed} role="status">
              {t('lesson.completed')}
            </p>
          ) : (
            <button type="button" className={styles.complete} onClick={() => onComplete(lesson.id)}>
              {t('lesson.complete')}
            </button>
          )}
          {next && (
            <button type="button" className={styles.secondary} onClick={() => open(next.id)}>
              {t('lesson.next', { title: next.title })}
            </button>
          )}
          <button type="button" className={styles.secondary} onClick={() => open(undefined)}>
            {t('lesson.back')}
          </button>
        </div>
      </article>
    );
  }

  return (
    <section aria-labelledby="lessons-title">
      <h2 id="lessons-title" className={styles.heading}>
        {t('lessons.title')}
      </h2>
      <p className={styles.intro}>
        {curriculum.lessons.length > 0 ? t('lessons.intro') : t('lessons.none')}
      </p>
      {standInFor !== undefined && (
        <p className={styles.intro} role="note">
          {t('lessons.standIn', { chosen: standInFor, shown: shared.instrument.name })}
        </p>
      )}
      {LEVELS.map((level) => {
        const modules = curriculum.modules.filter(
          (module) =>
            module.level === level &&
            curriculum.lessons.some(
              (item) => item.level === level && item.module === module.number,
            ),
        );
        if (modules.length === 0) return null;
        return (
          <section key={level} aria-label={t(`level.${level}`)} className={styles.level}>
            <h3 className={styles.levelName}>{t(`level.${level}`)}</h3>
            {modules.map((module) => (
              <div key={module.number} className={styles.module}>
                <h4>{t('lessons.module', { number: module.number, title: module.title })}</h4>
                <ol className={styles.lessonList}>
                  {curriculum.lessons
                    .filter((item) => item.level === level && item.module === module.number)
                    .map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          className={styles.lessonButton}
                          onClick={() => open(item.id)}
                        >
                          <span>{item.title}</span>
                          {completed.has(item.id) && (
                            <span className={styles.check}>
                              <span aria-hidden="true">✓</span>
                              <span className="visually-hidden">({t('lessons.done')})</span>
                            </span>
                          )}
                        </button>
                      </li>
                    ))}
                </ol>
              </div>
            ))}
          </section>
        );
      })}
    </section>
  );
}

/** The suggested lessons before this one that are not concluded yet. */
function missingBefore(
  lesson: Lesson,
  curriculum: Curriculum,
  completed: ReadonlySet<string>,
): readonly Lesson[] {
  return lesson.prerequisites
    .filter((id) => !completed.has(id))
    .flatMap((id) => curriculum.lessons.filter((item) => item.id === id));
}
