/** Time for the sound to fall by 60 dB. High notes fall faster, as on a real string. */
const DECAY_SECONDS = 4;
/** Silences the end of the sound, so that it does not click. */
const FADE_OUT_SECONDS = 0.05;
/** Where the string is pulled, as a part of its length. */
const PLUCK_POINT = 0.2;
const PICK_NOISE = 0.3;
/** Width of the smoothing of the attack: more is softer. */
const SOFTNESS_SECONDS = 0.0002;
/** Delay of the averaging filter, in samples. */
const FILTER_DELAY = 0.5;
/** Keeps the tuning filter stable. */
const MIN_FRACTION = 0.1;

/**
 * The sound of a plucked string, with no recording: Karplus-Strong synthesis. The shape
 * of the string goes round a loop as long as one period of the note and loses its highs on each turn.
 * A period is rarely a whole number of samples; an all-pass filter adds the missing fraction,
 * or the high notes would be out of tune.
 */
export function pluck(
  frequency: number,
  sampleRate: number,
  seconds: number,
): Float32Array<ArrayBuffer> {
  const period = sampleRate / frequency;
  const length = Math.floor(period - FILTER_DELAY - MIN_FRACTION);
  const fraction = period - FILTER_DELAY - length;
  const tuning = (1 - fraction) / (1 + fraction);
  const loss = 10 ** (-3 / (frequency * DECAY_SECONDS));

  const loop = pluckedString(length, sampleRate);
  const samples = new Float32Array(Math.round(sampleRate * seconds));
  let previous = 0;
  let previousFiltered = 0;
  let previousTuned = 0;
  for (let index = 0; index < samples.length; index++) {
    const position = index % length;
    const current = loop[position] as number;
    const filtered = (loss * (current + previous)) / 2;
    const tuned = tuning * (filtered - previousTuned) + previousFiltered;
    loop[position] = tuned;
    samples[index] = current;
    previous = current;
    previousFiltered = filtered;
    previousTuned = tuned;
  }
  return normalize(fadeOut(samples, sampleRate * FADE_OUT_SECONDS));
}

/**
 * One turn of the string right after the pluck: the pulse that a string pulled near the
 * bridge makes, plus a little noise for the pick. The pulse gives every note the same
 * balance between the note itself and its harmonics, which noise alone does not.
 */
function pluckedString(length: number, sampleRate: number): Float32Array {
  let seed = 1;
  const pulse = Float32Array.from({ length }, (_, index) => {
    seed = (seed * 48271) % 2147483647; // always the same noise, so that a note never changes
    const noise = (seed / 2147483647) * 2 - 1;
    return (index < length * PLUCK_POINT ? 1 : 0) + noise * PICK_NOISE;
  });
  const smooth = smoothLoop(pulse, Math.max(1, Math.round(sampleRate * SOFTNESS_SECONDS)));
  const mean = smooth.reduce((sum, value) => sum + value, 0) / length;
  return smooth.map((value) => value - mean);
}

/** Average of each sample with the ones before it, going round the loop. */
function smoothLoop(loop: Float32Array, width: number): Float32Array {
  return loop.map((_, index) => {
    let sum = 0;
    for (let back = 0; back < width; back++) {
      sum += loop[(index - back + loop.length * width) % loop.length] as number;
    }
    return sum / width;
  });
}

function fadeOut(
  samples: Float32Array<ArrayBuffer>,
  fadeLength: number,
): Float32Array<ArrayBuffer> {
  return samples.map(
    (sample, index) => sample * Math.min(1, (samples.length - 1 - index) / fadeLength),
  );
}

function normalize(samples: Float32Array<ArrayBuffer>): Float32Array<ArrayBuffer> {
  const peak = samples.reduce((max, sample) => Math.max(max, Math.abs(sample)), 0);
  return samples.map((sample) => sample / peak);
}
