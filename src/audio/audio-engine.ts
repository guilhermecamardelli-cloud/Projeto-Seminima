import type { Pitch } from '../core/pitch/index.ts';
import type { Subdivision, TimeSignature } from '../core/rhythm/index.ts';
import type { TimedStep } from '../core/sequence/index.ts';

export interface MetronomeSettings {
  readonly bpm: number;
  readonly timeSignature: TimeSignature;
  readonly subdivision: Subdivision;
}

export interface StepOptions {
  /** Starts again after the last step, until something stops it. */
  readonly loop?: boolean | undefined;
  /**
   * Clicks along, from the first step and on the same clock. It takes the place of a metronome
   * that is playing, which is told as with playMeasures, and it stops with the steps.
   */
  readonly metronome?: MetronomeSettings | undefined;
  /** Tells of each step as it sounds, by its index from 0. */
  readonly onStep?: ((index: number) => void) | undefined;
}

/**
 * Everything the app needs to make sound (ADR-0006). Notes and the metronome are two separate
 * lines. One note, chord or sequence sounds at a time: each call that plays stops the one that
 * was playing, but not the metronome, which keeps time while the notes come and go.
 * Browsers only allow sound after a click or a key press, so the first call has to come from one.
 */
export interface AudioEngine {
  /** Plays the pitches together: one is a note, several are a chord. */
  playTogether(pitches: readonly Pitch[]): void;
  /**
   * Holds the pitch as a steady tone, to tune by ear (US-406), until stop() or another call that
   * plays notes.
   */
  holdNote(pitch: Pitch): void;
  /** Plays one pitch after the other. Resolves at the end, or when something stops it. */
  playSequence(pitches: readonly Pitch[], secondsPerNote: number): Promise<void>;
  /**
   * Plays the steps one after the other (US-310): the pitches of a step together, for its
   * seconds; a step with no pitches is a rest. Resolves with true after the last step, or with
   * false when something stops it before. With loop it only ends that way.
   */
  playSteps(steps: readonly TimedStep[], options?: StepOptions): Promise<boolean>;
  /** Stops the notes, the steps and playMeasures. The metronome goes on. */
  stop(): void;
  /**
   * Starts the metronome, or changes the one that is playing from its next click: a new tempo
   * keeps the count, a new time signature or subdivision starts a new measure. onReplaced is
   * called when playMeasures takes its place.
   */
  startMetronome(settings: MetronomeSettings, onReplaced?: () => void): void;
  /**
   * Plays the metronome for some measures only, in place of one that is playing. onBeat tells
   * of each beat as it sounds, both numbers from 1. Resolves at the end of the last measure
   * with true, or with false when something stops it before.
   */
  playMeasures(
    settings: MetronomeSettings,
    measures: number,
    onBeat?: (measure: number, beat: number) => void,
  ): Promise<boolean>;
  stopMetronome(): void;
  /**
   * Where the metronome is now, in beats from its first click, on the clock of the sound:
   * 2.5 is halfway from the third beat to the fourth. Below 0 just before the first click.
   * Undefined when no metronome plays. For drawing, such as a pendulum (US-308).
   */
  metronomeBeat(): number | undefined;
  /** From 0 (silent) to 1, for the notes and the metronome. */
  setVolume(volume: number): void;
}

export const DEFAULT_VOLUME = 0.8;
