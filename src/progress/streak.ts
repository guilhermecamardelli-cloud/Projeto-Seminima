import { z } from 'zod';

/** Answers that make a day count, right or wrong (decision 45). A finished lesson also does. */
export const ANSWERS_PER_DAY = 10;

const DAY_IN_MS = 24 * 60 * 60 * 1000;

/** A calendar day, such as "2026-12-04". */
const day = z.iso.date();

export const streakSchema = z.looseObject({
  /** Days in a row, up to `lastDay`. It may be over by now: ask `streakOn`. */
  current: z.int().nonnegative(),
  /** The last day that counted. */
  lastDay: day.optional(),
  /** The answers of a day that does not count yet. */
  today: z.object({ day, answers: z.int().nonnegative() }).optional(),
});

export type Streak = Readonly<z.infer<typeof streakSchema>>;

const NO_STREAK: Streak = { current: 0 };

/** The streak as it stands on a given day. */
export interface StreakStatus {
  readonly days: number;
  /** Whether this day already counts. */
  readonly counted: boolean;
  /** Answers given on this day, while it does not count. */
  readonly answers: number;
}

/** The calendar day of a moment, in the time zone of the device. */
export function localDay(moment: Date): string {
  const pad = (value: number, length: number) => String(value).padStart(length, '0');
  const month = pad(moment.getMonth() + 1, 2);
  return `${pad(moment.getFullYear(), 4)}-${month}-${pad(moment.getDate(), 2)}`;
}

export function streakOn(streak: Streak = NO_STREAK, today: string): StreakStatus {
  const { current, lastDay } = streak;
  const gap = lastDay === undefined ? Infinity : daysBetween(lastDay, today);
  // The last day is "tomorrow" after a flight to the west. Further ahead, the clock was wrong.
  const counted = gap === 0 || gap === -1;
  return {
    days: counted || gap === 1 ? current : 0,
    counted,
    answers: !counted && streak.today?.day === today ? streak.today.answers : 0,
  };
}

/** Makes the day count, once. */
export function countDay(streak: Streak = NO_STREAK, today: string): Streak {
  const { days, counted } = streakOn(streak, today);
  if (counted) return streak;
  return { ...streak, current: days + 1, lastDay: today, today: undefined };
}

/** Adds one answer to the day, which counts when there are enough of them. */
export function countAnswer(streak: Streak = NO_STREAK, today: string): Streak {
  const status = streakOn(streak, today);
  if (status.counted) return streak;
  const answers = status.answers + 1;
  if (answers >= ANSWERS_PER_DAY) return countDay(streak, today);
  return { ...streak, today: { day: today, answers } };
}

/** Both days are read as UTC, where every day has 24 hours. */
function daysBetween(from: string, to: string): number {
  return (Date.parse(to) - Date.parse(from)) / DAY_IN_MS;
}
