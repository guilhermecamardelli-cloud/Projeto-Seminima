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

/** What an opened file holds (US-703): its title, if any, and the names of its tracks. */
export interface ScoreFile {
  readonly title: string;
  readonly tracks: readonly string[];
}

/** The file is not a score the library reads (US-703). */
export class InvalidScoreFileError extends Error {
  override readonly name = 'InvalidScoreFileError';
}

/** Draws a score file the user opened (US-703, ADR-0005), one track at a time. */
export interface FileScoreRenderer {
  /**
   * Reads the file. Notes without strings and frets are placed on the instrument.
   * Rejects with InvalidScoreFileError when it is not a score.
   */
  load(bytes: Uint8Array, instrument: InstrumentDefinition): Promise<ScoreFile>;
  /** Draws one track of the file loaded last, as staff and tablature; done when on screen. */
  showTrack(index: number): Promise<void>;
  destroy(): void;
}

export type CreateFileScoreRenderer = (element: HTMLElement) => Promise<FileScoreRenderer>;
