import type { InstrumentDefinition } from '../../core/instrument/index.ts';
import type { Bar } from '../../core/sequence/index.ts';

/** What a tablature shows: the instrument, for its strings and tuning, and the written bars. */
export interface TablatureScore {
  readonly instrument: InstrumentDefinition;
  readonly bars: readonly Bar[];
}

/**
 * Draws tablature in an element (ADR-0005). The app knows only this interface: the library
 * behind it can change, and the tests use a fake.
 */
export interface ScoreRenderer {
  /** Draws the score in place of the one before; done when it is on screen. */
  show(score: TablatureScore): Promise<void>;
  /** Marks the figures of a step of the sequence; undefined clears the mark. */
  highlight(step: number | undefined): void;
  destroy(): void;
}

/** Makes a renderer for the element. It may load the library first. */
export type CreateScoreRenderer = (element: HTMLElement) => Promise<ScoreRenderer>;
