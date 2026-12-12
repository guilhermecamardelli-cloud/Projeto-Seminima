import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ANSWERS_PER_DAY,
  completeLesson,
  countAnswer,
  countDay,
  EMPTY_PROGRESS,
  localDay,
  POINTS_PER_HIT,
  recordAnswer,
  streakOn,
  type Progress,
  type Streak,
} from './index.ts';

const today = () => localDay(new Date());

/** The local time of the device, whatever the time zone of the machine that runs the tests. */
function setClock(...[year, month, date, hour = 12, minute = 0]: number[]) {
  vi.setSystemTime(new Date(year!, month! - 1, date, hour, minute));
}

function answer(progress: Progress, times: number, correct = false): Progress {
  let next = progress;
  for (let i = 0; i < times; i++) next = recordAnswer(next, 'find-note', correct, today());
  return next;
}

describe('the streak, with a simulated clock (US-905)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    setClock(2026, 12, 4);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('counts a day with ten answers, right or wrong, of any exercise', () => {
    let progress = answer(EMPTY_PROGRESS, 5, true);
    progress = answer(progress, 3, false);
    progress = recordAnswer(progress, 'metronome-drill', false, today());
    expect(streakOn(progress.streak, today())).toEqual({ days: 0, counted: false, answers: 9 });
    progress = recordAnswer(progress, 'identify-chord', true, today());
    expect(streakOn(progress.streak, today())).toEqual({ days: 1, counted: true, answers: 0 });
  });

  it('counts a day with one lesson, and only once', () => {
    let progress = completeLesson(EMPTY_PROGRESS, 'a', today());
    progress = completeLesson(progress, 'b', today());
    progress = answer(progress, 2 * ANSWERS_PER_DAY);
    expect(progress.streak).toMatchObject({ current: 1, lastDay: '2026-12-04' });
  });

  it('does not count a lesson that was already concluded', () => {
    const progress = { ...EMPTY_PROGRESS, completedLessons: ['a'] };
    expect(completeLesson(progress, 'a', today())).toBe(progress);
  });

  it('grows on days in a row, across the end of the month and of the year', () => {
    let progress = EMPTY_PROGRESS;
    for (const [year, month, date] of [
      [2026, 12, 30],
      [2026, 12, 31],
      [2027, 1, 1],
    ]) {
      setClock(year!, month!, date!);
      progress = answer(progress, ANSWERS_PER_DAY);
    }
    expect(streakOn(progress.streak, today()).days).toBe(3);
  });

  it('turns the day at the local midnight', () => {
    setClock(2026, 12, 4, 23, 59);
    let progress = completeLesson(EMPTY_PROGRESS, 'a', today());
    setClock(2026, 12, 5, 0, 1);
    expect(streakOn(progress.streak, today())).toEqual({ days: 1, counted: false, answers: 0 });
    progress = completeLesson(progress, 'b', today());
    expect(streakOn(progress.streak, today()).days).toBe(2);
  });

  it('does not carry the answers of a day to the next', () => {
    const progress = answer(EMPTY_PROGRESS, 9);
    setClock(2026, 12, 5);
    expect(streakOn(answer(progress, 1).streak, today())).toEqual({
      days: 0,
      counted: false,
      answers: 1,
    });
  });

  it('goes back to zero when a day is skipped, and starts again from one', () => {
    let progress = completeLesson(EMPTY_PROGRESS, 'a', today());
    setClock(2026, 12, 5);
    progress = completeLesson(progress, 'b', today());
    setClock(2026, 12, 7);
    expect(streakOn(progress.streak, today()).days).toBe(0);
    progress = completeLesson(progress, 'c', today());
    expect(streakOn(progress.streak, today()).days).toBe(1);
  });

  it('gives ten points for each right answer, and none for a wrong one', () => {
    const progress = answer(answer(EMPTY_PROGRESS, 3, true), 4, false);
    expect(progress.score).toEqual({ total: 3 * POINTS_PER_HIT });
  });
});

describe('a last day that is ahead of the clock', () => {
  const streak: Streak = { current: 4, lastDay: '2026-12-04' };

  it('already counts after a flight to the west', () => {
    expect(streakOn(streak, '2026-12-03')).toMatchObject({ days: 4, counted: true });
    expect(countDay(streak, '2026-12-03')).toBe(streak);
    expect(countAnswer(streak, '2026-12-03')).toBe(streak);
  });

  it('starts again when the clock was wrong', () => {
    expect(countDay(streak, '2026-11-20')).toMatchObject({ current: 1, lastDay: '2026-11-20' });
  });
});
