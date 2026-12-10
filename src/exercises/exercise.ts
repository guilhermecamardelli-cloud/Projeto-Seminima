import type { InstrumentDefinition } from '../core/instrument/index.ts';

/** What an exercise needs from outside: the instrument and a source of chance. */
export interface ExerciseContext {
  readonly instrument: InstrumentDefinition;
  /** From 0 (included) to 1 (excluded), like Math.random. Tests give a fixed sequence. */
  readonly random: () => number;
}

/**
 * One type of exercise (Strategy, 06-arquitetura §3.2). The engine gives data, not text:
 * the ui writes the question and the explanation, in the user's notation.
 */
export interface ExerciseType<Params, Question, Answer, Result, Solution> {
  readonly id: string;
  /** A new question, never the same as the previous one when there is another. */
  generate(params: Params, context: ExerciseContext, previous?: Question): Question;
  check(question: Question, answer: Answer, context: ExerciseContext): Result;
  /** The right answer, to show after a mistake (or to confirm a hit). */
  explain(question: Question, context: ExerciseContext): Solution;
}

/** One of the items, chosen with the context's chance. */
export function pick<Item>(items: readonly Item[], random: () => number): Item {
  if (items.length === 0) throw new RangeError('Nothing to pick from');
  return items[Math.min(items.length - 1, Math.floor(random() * items.length))]!;
}
