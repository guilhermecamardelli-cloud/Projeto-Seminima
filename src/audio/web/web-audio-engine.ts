import { pitchToFrequency, pitchToMidi, type Pitch } from '../../core/pitch/index.ts';
import { DEFAULT_VOLUME, type AudioEngine } from '../audio-engine.ts';
import { pluck } from './pluck.ts';

const NOTE_SECONDS = 3;
/** Time to silence a note that is cut short, so that it does not click. */
const RELEASE_SECONDS = 0.03;
/** The last note of a sequence rings a little longer. */
const LAST_NOTE_EXTRA_SECONDS = 0.8;
/** Six notes together, each at this level over the square root of 6, do not distort. */
const NOTE_GAIN = 0.4;

interface Output {
  readonly context: AudioContext;
  readonly master: GainNode;
}

interface Voice {
  readonly source: AudioBufferSourceNode;
  readonly gain: GainNode;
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
  ): Voice {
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

  function stop(): void {
    if (output) {
      const now = output.context.currentTime;
      for (const voice of voices) release(voice, now);
    }
    voices = [];
    finishSequence?.();
    finishSequence = undefined;
  }

  return {
    playTogether(pitches) {
      stop();
      const current = open();
      const ready = pitches.map((pitch) => bufferOf(current.context, pitch));
      const start = current.context.currentTime;
      const level = NOTE_GAIN / Math.sqrt(pitches.length);
      for (const buffer of ready) startVoice(current, buffer, start, level);
    },

    playSequence(pitches, secondsPerNote) {
      stop();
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

    stop,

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

function release({ source, gain }: Voice, time: number): void {
  gain.gain.cancelScheduledValues(time);
  gain.gain.setTargetAtTime(0, time, RELEASE_SECONDS / 3);
  source.stop(time + RELEASE_SECONDS * 2);
}
