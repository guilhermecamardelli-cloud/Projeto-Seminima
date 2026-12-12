import { ANSWERS_PER_DAY, streakOn, type Streak } from '../progress/index.ts';
import { t } from './strings.ts';
import styles from './study-bar.module.css';
import { useToday } from './use-today.ts';

interface StudyBarProps {
  readonly streak: Streak | undefined;
  readonly score: number;
}

/** The streak of days, how much is left for today to count, and the points (US-905). */
export function StudyBar({ streak, score }: StudyBarProps) {
  const { days, counted, answers } = streakOn(streak, useToday());
  const needed = ANSWERS_PER_DAY;
  return (
    <section className={styles.study} aria-label={t('streak.label')}>
      <dl className={styles.numbers}>
        <div>
          <dt>{t('streak.days')}</dt>
          <dd>{days === 1 ? t('streak.oneDay') : t('streak.manyDays', { days })}</dd>
        </div>
        <div>
          <dt>{t('streak.today')}</dt>
          <dd>{counted ? t('streak.counted') : t('streak.answers', { answers, needed })}</dd>
        </div>
        <div>
          <dt>{t('streak.score')}</dt>
          <dd>{score.toLocaleString('pt-BR')}</dd>
        </div>
      </dl>
      {/* Always here: if it went away, the neck would jump in the middle of an exercise. */}
      <p className={styles.hint}>{t('streak.hint', { needed })}</p>
    </section>
  );
}
