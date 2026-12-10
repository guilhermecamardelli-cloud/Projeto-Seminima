/** The score of one practice session: it starts at zero each time (US-601). */
export interface SessionScore {
  readonly answered: number;
  readonly correct: number;
}

export const EMPTY_SCORE: SessionScore = { answered: 0, correct: 0 };

export function addAnswer(score: SessionScore, correct: boolean): SessionScore {
  return { answered: score.answered + 1, correct: score.correct + (correct ? 1 : 0) };
}
