import { pitchToFrequency, pitchToMidi, type Pitch } from '../../core/pitch/index.ts';
import { clickSeconds, measureClicks, type Click } from '../../core/rhythm/index.ts';
import type { TimedStep } from '../../core/sequence/index.ts';
import {
  DEFAULT_VOLUME,
  type AudioEngine,
  type MetronomeSettings,
  type StepOptions,
} from '../audio-engine.ts';
import { click } from './click.ts';
import { pluck } from './pluck.ts';

const NOTE_SECONDS = 3;
/** Time to silence a note that is cut short, so that it does not click. */
const RELEASE_SECONDS = 0.03;
/** The last note of a sequence rings a little longer. */
const LAST_NOTE_EXTRA_SECONDS = 0.8;
/** How long a slide takes to reach the new note, and a bend to reach its height (US-802). */
const SLIDE_SECONDS = 0.08;
const BEND_SECONDS = 0.2;
/** Six notes together, each at this level over the square root of 6, do not distort. */
const NOTE_GAIN = 0.4;
/** A held tone sounds louder than a plucked note, which fades: a bit lower (US-406). */
const HELD_GAIN = 0.25;

/**
 * The metronome is scheduled on the clock of the audio, not on timers (ADR-0006, RNF-04):
 * a timer wakes up often and books the clicks that fall in the next stretch of time.
 * A late timer only books later; the clicks keep their time.
 */
const SCHEDULE_EVERY_MS = 25;
const LOOKAHEAD_SECONDS = 0.1;
/** The first click waits this long, so that it is not late. Too short to be heard as a delay. */
const FIRST_CLICK_SECONDS = 0.03;
/** Enough booked beats to know where the metronome is: the last ones that sounded, and the next. */
const KEPT_BEATS = 4;
/** Higher and louder on the accent, lower and softer between the beats. */
const CLICK_SOUNDS: Readonly<Record<Click['kind'], { frequency: number; gain: number }>> = {
  accent: { frequency: 1760, gain: 0.5 },
  beat: { frequency: 1320, gain: 0.3 },
  subdivision: { frequency: 990, gain: 0.15 },
};

interface Output {
  readonly context: AudioContext;
  readonly master: GainNode;
}

interface Voice {
  readonly source: AudioScheduledSourceNode;
  readonly gain: GainNode;
}

/** A plucked note, whose pitch can glide (US-802). */
interface StringVoice extends Voice {
  readonly source: AudioBufferSourceNode;
}

/** A note that goes on into the next step, which slides from it (US-802). */
interface Carried {
  readonly voice: StringVoice;
  /** The pitch it was plucked at, and how far it has glided from it, in cents. */
  readonly midi: number;
  readonly cents: number;
}

interface Metronome {
  settings: MetronomeSettings;
  clicks: readonly Click[];
  /** The next click to book, in clicks. */
  index: number;
  /** When it sounds, on the clock of the audio. */
  time: number;
  /** When the last booked click sounds, undefined before the first. */
  previous: number | undefined;
  readonly timer: ReturnType<typeof setInterval>;
  /** Booked and not yet over, to stop them at once. */
  readonly booked: Set<AudioBufferSourceNode>;
  onReplaced: (() => void) | undefined;
  /** Only for playMeasures: it ends, and tells of its beats. */
  readonly limit: Limit | undefined;
  /** Clicks along with playSteps, and stops with them. */
  readonly withSteps: boolean;
  /** The beats booked lately, counted from 0, for metronomeBeat. */
  readonly beats: { readonly time: number; readonly count: number }[];
}

/** The steps of playSteps, booked a little ahead as the metronome is. */
interface Stepper {
  readonly steps: readonly TimedStep[];
  readonly loop: boolean;
  /** The next step to book. */
  index: number;
  /** When it starts, on the clock of the audio. After the last step, when they end. */
  time: number;
  done: boolean;
  /** Booked steps that did not start yet. */
  readonly upcoming: { readonly time: number; readonly index: number }[];
  readonly timer: ReturnType<typeof setInterval>;
  readonly onStep: ((index: number) => void) | undefined;
  readonly end: (finished: boolean) => void;
  /** The note of the last booked step, when the next step slides from it. */
  carried: Carried | undefined;
}

interface Limit {
  /** Clicks still to book. */
  left: number;
  /** Booked beats that did not sound yet. */
  upcoming: { readonly time: number; readonly measure: number; readonly beat: number }[];
  measure: number;
  readonly onBeat: ((measure: number, beat: number) => void) | undefined;
  readonly end: (finished: boolean) => void;
}

/** Sound through the Web Audio API. The context is only created on the first sound. */
export function createWebAudioEngine(
  createContext: () => AudioContext = () => new AudioContext(),
): AudioEngine {
  let output: Output | undefined;
  let volume = DEFAULT_VOLUME;
  let voices: Voice[] = [];
  let finishSequence: (() => void) | undefined;
  const buffers = new Map<number, AudioBuffer>();
  const clickBuffers = new Map<Click['kind'], AudioBuffer>();
  let metronome: Metronome | undefined;
  let stepper: Stepper | undefined;

  function open(): Output {
    if (output === undefined) {
      const context = createContext();
      const master = context.createGain();
      master.gain.value = gainOf(volume);
      master.connect(context.destination);
      output = { context, master };
    }
    // Suspended until the first click; phones also suspend it, after a call for example.
    if (output.context.state !== 'running') void output.context.resume();
    return output;
  }

  function bufferOf(context: AudioContext, pitch: Pitch): AudioBuffer {
    const midi = pitchToMidi(pitch);
    let buffer = buffers.get(midi);
    if (buffer === undefined) {
      const samples = pluck(pitchToFrequency(pitch), context.sampleRate, NOTE_SECONDS);
      buffer = context.createBuffer(1, samples.length, context.sampleRate);
      buffer.copyToChannel(samples, 0);
      buffers.set(midi, buffer);
    }
    return buffer;
  }

  function startVoice(
    { context, master }: Output,
    buffer: AudioBuffer,
    start: number,
    level: number,
  ): StringVoice {
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    gain.gain.value = level;
    source.connect(gain).connect(master);
    source.start(start);
    const voice = { source, gain };
    voices.push(voice);
    return voice;
  }

  function bookSteps(current: Output, playing: Stepper): void {
    const { context } = current;
    // Back from a pause (a hidden tab, a call): carry on from now, without a burst of notes.
    if (!playing.done && playing.time < context.currentTime) {
      playing.time = context.currentTime + FIRST_CLICK_SECONDS;
    }
    const until = context.currentTime + LOOKAHEAD_SECONDS;
    while (!playing.done && playing.time < until) {
      const step = playing.steps[playing.index]!;
      const { pitches, seconds } = step;
      const isLast = playing.index === playing.steps.length - 1;
      const end = playing.time + seconds;
      const ring = isLast && !playing.loop ? LAST_NOTE_EXTRA_SECONDS : 0;
      const level = NOTE_GAIN / Math.sqrt(pitches.length);
      const next = isLast
        ? playing.loop
          ? playing.steps[0]
          : undefined
        : playing.steps[playing.index + 1];
      // A slide goes from one note to one note: the note of this step rings on into the next.
      const slidesOn = next?.slide === true && next.pitches.length === 1 && pitches.length === 1;
      const carried = playing.carried;
      playing.carried = undefined;
      if (step.slide === true && carried !== undefined && pitches.length === 1) {
        const cents = (pitchToMidi(pitches[0]!) - carried.midi) * 100;
        glide(carried.voice, carried.cents, cents, playing.time, SLIDE_SECONDS, seconds);
        if (slidesOn) playing.carried = { ...carried, cents };
        else release(carried.voice, end + ring);
      } else {
        for (const pitch of pitches) {
          const voice = startVoice(current, bufferOf(context, pitch), playing.time, level);
          voice.source.onended = () => {
            voices = voices.filter((other) => other !== voice);
          };
          const cents = (step.bend ?? 0) * 100;
          if (cents !== 0) glide(voice, 0, cents, playing.time, BEND_SECONDS, seconds);
          if (slidesOn) playing.carried = { voice, midi: pitchToMidi(pitch), cents };
          else release(voice, end + ring);
        }
      }
      playing.upcoming.push({ time: playing.time, index: playing.index });
      playing.time = end;
      if (!isLast) playing.index += 1;
      else if (playing.loop) playing.index = 0;
      else playing.done = true;
    }
    while (playing.upcoming[0] && playing.upcoming[0].time <= context.currentTime) {
      // Taken out first: with no onStep, onStep?.(…) would not run its argument.
      const { index } = playing.upcoming.shift()!;
      playing.onStep?.(index);
    }
    // playing.time is now where the last step ends.
    if (playing.done && playing.time <= context.currentTime) finishSteps(true);
  }

  function finishSteps(finished: boolean): void {
    if (stepper === undefined) return;
    const { timer, end } = stepper;
    clearInterval(timer);
    stepper = undefined;
    if (metronome?.withSteps) stopMetronome();
    end(finished);
  }

  function clickBufferOf(context: AudioContext, kind: Click['kind']): AudioBuffer {
    let buffer = clickBuffers.get(kind);
    if (buffer === undefined) {
      const samples = click(CLICK_SOUNDS[kind].frequency, context.sampleRate);
      buffer = context.createBuffer(1, samples.length, context.sampleRate);
      buffer.copyToChannel(samples, 0);
      clickBuffers.set(kind, buffer);
    }
    return buffer;
  }

  function bookClicks(current: Output, beat: Metronome): void {
    const { context, master } = current;
    const { limit } = beat;
    const isOver = () => limit?.left === 0;
    // Back from a pause (a hidden tab, a call): carry on from now, without a burst of clicks.
    if (!isOver() && beat.time < context.currentTime)
      beat.time = context.currentTime + FIRST_CLICK_SECONDS;
    const until = context.currentTime + LOOKAHEAD_SECONDS;
    while (beat.time < until && !isOver()) {
      const { kind, beat: number } = beat.clicks[beat.index]!;
      const source = context.createBufferSource();
      const gain = context.createGain();
      source.buffer = clickBufferOf(context, kind);
      gain.gain.value = CLICK_SOUNDS[kind].gain;
      source.connect(gain).connect(master);
      source.onended = () => beat.booked.delete(source);
      source.start(beat.time);
      beat.booked.add(source);
      if (kind !== 'subdivision') {
        const count = (beat.beats.at(-1)?.count ?? -1) + 1;
        beat.beats.push({ time: beat.time, count });
        if (beat.beats.length > KEPT_BEATS) beat.beats.shift();
      }
      beat.previous = beat.time;
      beat.time += clickSeconds(beat.settings.subdivision, beat.settings.bpm);
      beat.index = (beat.index + 1) % beat.clicks.length;
      if (limit) {
        if (kind === 'accent') limit.measure += 1;
        if (kind !== 'subdivision') {
          limit.upcoming.push({ time: beat.previous, measure: limit.measure, beat: number });
        }
        limit.left -= 1;
      }
    }
    if (limit === undefined) return;
    while (limit.upcoming[0] && limit.upcoming[0].time <= context.currentTime) {
      const { measure, beat: number } = limit.upcoming.shift()!;
      limit.onBeat?.(measure, number);
    }
    // beat.time is now where the next measure would start.
    if (isOver() && beat.time <= context.currentTime) {
      clearInterval(beat.timer);
      metronome = undefined;
      limit.end(true);
    }
  }

  function beginMetronome(
    settings: MetronomeSettings,
    onReplaced?: () => void,
    limitOf?: (clicksPerMeasure: number) => Limit,
    stepsStart?: number,
  ): void {
    const clicks = measureClicks(settings.timeSignature, settings.subdivision);
    const current = open();
    const beat: Metronome = {
      settings,
      clicks,
      index: 0,
      time: stepsStart ?? current.context.currentTime + FIRST_CLICK_SECONDS,
      previous: undefined,
      timer: setInterval(() => bookClicks(current, beat), SCHEDULE_EVERY_MS),
      booked: new Set(),
      onReplaced,
      limit: limitOf?.(clicks.length),
      withSteps: stepsStart !== undefined,
      beats: [],
    };
    metronome = beat;
    bookClicks(current, beat);
  }

  function stopMetronome(): void {
    if (metronome === undefined) return;
    const { timer, booked, limit } = metronome;
    clearInterval(timer);
    for (const source of booked) source.stop();
    metronome = undefined;
    limit?.end(false);
  }

  function stopNotes(): void {
    if (output) {
      const now = output.context.currentTime;
      for (const voice of voices) release(voice, now);
    }
    voices = [];
    finishSequence?.();
    finishSequence = undefined;
    finishSteps(false);
  }

  /** Takes the place of a metronome of the user; tells it, as playMeasures does. */
  function replaceMetronome(): void {
    const replaced = metronome?.onReplaced;
    stopMetronome();
    replaced?.();
  }

  return {
    playTogether(pitches) {
      stopNotes();
      const current = open();
      const ready = pitches.map((pitch) => bufferOf(current.context, pitch));
      const start = current.context.currentTime;
      const level = NOTE_GAIN / Math.sqrt(pitches.length);
      for (const buffer of ready) startVoice(current, buffer, start, level);
    },

    holdNote(pitch) {
      stopNotes();
      const current = open();
      const { context, master } = current;
      // A triangle wave: steady and soft, with a clear pitch to tune against.
      const tone = context.createOscillator();
      tone.type = 'triangle';
      tone.frequency.value = pitchToFrequency(pitch);
      const gain = context.createGain();
      const start = context.currentTime;
      gain.gain.value = 0;
      // A short fade in, so that it starts without a click.
      gain.gain.setTargetAtTime(HELD_GAIN, start, 0.01);
      tone.connect(gain).connect(master);
      tone.start(start);
      voices.push({ source: tone, gain });
    },

    playSequence(pitches, secondsPerNote) {
      stopNotes();
      if (pitches.length === 0) return Promise.resolve();
      const current = open();
      // Made before reading the clock: making the sounds takes time.
      const ready = pitches.map((pitch) => bufferOf(current.context, pitch));
      const start = current.context.currentTime;
      const started = ready.map((buffer, index) =>
        startVoice(current, buffer, start + index * secondsPerNote, NOTE_GAIN),
      );
      started.forEach((voice, index) => {
        const extra = index === started.length - 1 ? LAST_NOTE_EXTRA_SECONDS : 0;
        release(voice, start + (index + 1) * secondsPerNote + extra);
      });
      return new Promise((resolve) => {
        finishSequence = resolve;
        started.at(-1)!.source.onended = () => resolve();
      });
    },

    playSteps(steps, options: StepOptions = {}) {
      const { loop = false, metronome: click, onStep } = options;
      if (click) clickSeconds(click.subdivision, click.bpm); // rejects a tempo that is not one
      stopNotes();
      if (steps.length === 0) return Promise.resolve(true);
      const current = open();
      // Made before reading the clock: making the sounds takes time.
      for (const { pitches } of steps) {
        for (const pitch of pitches) bufferOf(current.context, pitch);
      }
      const start = current.context.currentTime + FIRST_CLICK_SECONDS;
      if (click) {
        replaceMetronome();
        beginMetronome(click, undefined, undefined, start);
      }
      return new Promise((end) => {
        const playing: Stepper = {
          steps,
          loop,
          index: 0,
          time: start,
          done: false,
          upcoming: [],
          timer: setInterval(() => bookSteps(current, playing), SCHEDULE_EVERY_MS),
          onStep,
          end,
          carried: undefined,
        };
        stepper = playing;
        bookSteps(current, playing);
      });
    },

    stop() {
      stopNotes();
      if (metronome?.limit) stopMetronome();
    },

    startMetronome(settings, onReplaced) {
      clickSeconds(settings.subdivision, settings.bpm); // rejects a tempo that is not one
      // The user's own metronome takes over the clicks; the steps go on without theirs.
      if (metronome?.limit || metronome?.withSteps) stopMetronome();
      if (metronome === undefined) {
        beginMetronome(settings, onReplaced);
        return;
      }
      open(); // wakes the sound up, if the phone put it to sleep
      const clicks = measureClicks(settings.timeSignature, settings.subdivision);
      const newMeasure =
        clicks.length !== metronome.clicks.length ||
        settings.timeSignature !== metronome.settings.timeSignature;
      metronome.settings = settings;
      metronome.onReplaced = onReplaced;
      if (newMeasure) {
        metronome.clicks = clicks;
        metronome.index = 0;
      }
      if (metronome.previous !== undefined) {
        metronome.time = metronome.previous + clickSeconds(settings.subdivision, settings.bpm);
      }
    },

    playMeasures(settings, measures, onBeat) {
      clickSeconds(settings.subdivision, settings.bpm); // rejects a tempo that is not one
      replaceMetronome();
      return new Promise((end) => {
        beginMetronome(settings, undefined, (clicksPerMeasure) => ({
          left: measures * clicksPerMeasure,
          upcoming: [],
          measure: 0,
          onBeat,
          end,
        }));
      });
    },

    stopMetronome,

    metronomeBeat() {
      if (metronome === undefined || output === undefined) return undefined;
      const now = output.context.currentTime;
      const { beats, settings } = metronome;
      const beatSeconds = 60 / settings.bpm;
      const last = beats.findLast(({ time }) => time <= now);
      if (last === undefined) {
        const first = beats[0];
        return first && first.count - (first.time - now) / beatSeconds;
      }
      // The next beat, when it is booked already, says how long this one lasts, tempo changes included.
      const next = beats.find(({ count }) => count === last.count + 1);
      const length = next ? next.time - last.time : beatSeconds;
      return last.count + Math.min(1, (now - last.time) / length);
    },

    setVolume(value) {
      volume = value;
      if (output) {
        // A short glide: a sudden change crackles.
        output.master.gain.setTargetAtTime(gainOf(value), output.context.currentTime, 0.01);
      }
    },
  };
}

/** The ear does not hear loudness in a straight line; the square feels even along the slider. */
function gainOf(volume: number): number {
  return volume ** 2;
}

/**
 * Moves the pitch of a sounding note from one height to another, in cents, without plucking it
 * again (US-802): quickly for a slide, a little slower for a bend, and never past half the step.
 */
function glide(
  { source }: StringVoice,
  from: number,
  to: number,
  start: number,
  seconds: number,
  stepSeconds: number,
): void {
  source.detune.setValueAtTime(from, start);
  source.detune.linearRampToValueAtTime(to, start + Math.min(seconds, stepSeconds / 2));
}

function release({ source, gain }: Voice, time: number): void {
  gain.gain.cancelScheduledValues(time);
  gain.gain.setTargetAtTime(0, time, RELEASE_SECONDS / 3);
  source.stop(time + RELEASE_SECONDS * 2);
}
