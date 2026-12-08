import type { Pitch } from '../core/pitch/index.ts';

/**
 * Everything the app needs to make sound (ADR-0006). One thing sounds at a time: each call
 * that plays stops what was playing. Browsers only allow sound after a click or a key press,
 * so the first call has to come from one.
 */
export interface AudioEngine {
  /** Plays the pitches together: one is a note, several are a chord. */
  playTogether(pitches: readonly Pitch[]): void;
  /** Plays one pitch after the other. Resolves at the end, or when something stops it. */
  playSequence(pitches: readonly Pitch[], secondsPerNote: number): Promise<void>;
  stop(): void;
  /** From 0 (silent) to 1. */
  setVolume(volume: number): void;
}

export const DEFAULT_VOLUME = 0.8;
