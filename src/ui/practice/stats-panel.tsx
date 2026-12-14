import { useId } from 'react';
import { formatNote, type NotationStyle } from '../../core/notation/index.ts';
import { InvalidNoteError, parseNote } from '../../core/pitch/index.ts';
import type { Progress } from '../../progress/index.ts';
import { hasString, t } from '../strings.ts';
import styles from './practice.module.css';

/** How many days the history shows (US-902). */
export const HISTORY_DAYS = 14;

interface StatsPanelProps {
  readonly progress: Progress;
  /** The local day, as "YYYY-MM-DD". */
  readonly today: string;
  readonly notation: NotationStyle;
}

/** The user's numbers (US-902): hits by exercise type, the last days and the tempo records. */
export function StatsPanel({ progress, today, notation }: StatsPanelProps) {
  const id = useId();
  const types = Object.entries(progress.exerciseStats).filter(([, s]) => s.attempts > 0);
  const days = lastDays(today, HISTORY_DAYS)
    .map((day) => ({ day, ...progress.answersByDay?.[day] }))
    .filter((entry) => (entry.attempts ?? 0) > 0);
  const drills = Object.entries(progress.bpmHistory ?? {}).filter(([, list]) => list.length > 0);

  return (
    <section className={styles.stats} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className={styles.heading}>
        {t('stats.title')}
      </h2>

      <h3 className={styles.statsTitle}>{t('stats.byType')}</h3>
      {types.length === 0 ? (
        <p className={styles.intro}>{t('stats.noAnswers')}</p>
      ) : (
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">{t('stats.type')}</th>
              <th scope="col">{t('stats.answers')}</th>
              <th scope="col">{t('stats.hits')}</th>
            </tr>
          </thead>
          <tbody>
            {types.map(([type, { attempts, correct }]) => (
              <tr key={type}>
                <th scope="row">{typeName(type)}</th>
                <td>{attempts}</td>
                <td>{percent(correct, attempts)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h3 className={styles.statsTitle}>{t('stats.byDay', { days: HISTORY_DAYS })}</h3>
      {days.length === 0 ? (
        <p className={styles.intro}>{t('stats.noDays', { days: HISTORY_DAYS })}</p>
      ) : (
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">{t('stats.day')}</th>
              <th scope="col">{t('stats.answers')}</th>
              <th scope="col">{t('stats.hits')}</th>
            </tr>
          </thead>
          <tbody>
            {days.map(({ day, attempts = 0, correct = 0 }) => (
              <tr key={day}>
                <th scope="row">{dayName(day)}</th>
                <td>{attempts}</td>
                <td>{percent(correct, attempts)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h3 className={styles.statsTitle}>{t('stats.bpm')}</h3>
      {drills.length === 0 ? (
        <p className={styles.intro}>{t('stats.noBpm')}</p>
      ) : (
        <ul className={styles.records}>
          {drills.map(([drill, list]) => (
            <li key={drill}>
              <strong>{drillName(drill, notation)}</strong>{' '}
              <span>
                {list
                  .map(({ day, bpm }) => t('stats.bpmOn', { bpm, day: dayName(day) }))
                  .join(' → ')}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function percent(correct: number, attempts: number): string {
  return `${Math.round((correct / attempts) * 100)}%`;
}

/** "2026-12-14" → "14/12". */
function dayName(day: string): string {
  const [, month, date] = day.split('-');
  return `${date}/${month}`;
}

/** The days up to today, oldest last, as "YYYY-MM-DD". */
function lastDays(today: string, count: number): string[] {
  const [year, month, date] = today.split('-').map(Number);
  return Array.from({ length: count }, (_, back) =>
    new Date(Date.UTC(year!, month! - 1, date! - back)).toISOString().slice(0, 10),
  );
}

function typeName(type: string): string {
  const key = `stats.type.${type}`;
  return hasString(key) ? t(key) : type;
}

/** A drill's record key is root-scale-figure, such as "C-minor-pentatonic-eighth". */
function drillName(drill: string, notation: NotationStyle): string {
  const parts = drill.split('-');
  const [root, figure] = [parts[0]!, parts.at(-1)!];
  const scale = parts.slice(1, -1).join('-');
  const scaleKey = `scale.${scale}`;
  const figureKey = `figure.${figure}`;
  if (!hasString(scaleKey) || !hasString(figureKey)) return drill;
  try {
    return `${formatNote(parseNote(root), notation)} ${t(scaleKey)}, ${t(figureKey)}`;
  } catch (error) {
    if (error instanceof InvalidNoteError) return drill;
    throw error;
  }
}
