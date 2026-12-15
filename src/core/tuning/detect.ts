/**
 * Pitch detection for the tuner (US-405), with YIN (ADR-0012): the normalized difference of
 * the frame against itself, delayed, finds the period even when the 2nd harmonic is stronger
 * than the fundamental, as on a plucked string. Pure: it only reads numbers.
 */

/**
 * Below this, the frame is silence: no note is shown. Very low, because a phone's microphone
 * hears an acoustic guitar at about 0.005 and an unplugged electric at about 0.0005 (#119, #122).
 * Noise is turned away by YIN, not by this gate.
 */
const MIN_LEVEL = 0.0002;
/** How far the normalized difference must dip to count as a period. Lower is stricter. */
const THRESHOLD = 0.12;
/**
 * When nothing dips below THRESHOLD, the deepest dip still counts if it is below this: a real
 * string in a room is less periodic than a clean tone (#119). Noise alone stays above it.
 */
const FALLBACK_THRESHOLD = 0.3;
/** The highest note looked for: above the 24th fret of the thinnest guitar string. */
const MAX_FREQUENCY_HZ = 1400;

/**
 * The fundamental frequency of a frame of samples, in Hz, or undefined when there is no clear
 * note. The lowest frequency found is `sampleRate / (samples.length / 2)`: 47 Hz for 2048
 * samples at 48 kHz.
 */
export function detectFrequency(
  samples: ArrayLike<number>,
  sampleRate: number,
): number | undefined {
  const half = Math.floor(samples.length / 2);
  if (half < 2 || level(samples) < MIN_LEVEL) return undefined;
  const difference = new Float64Array(half);
  for (let tau = 1; tau < half; tau++) {
    let sum = 0;
    for (let i = 0; i < half; i++) {
      const delta = samples[i]! - samples[i + tau]!;
      sum += delta * delta;
    }
    difference[tau] = sum;
  }
  // Cumulative mean normalized difference: 1 at tau 0, dips near 0 at each period.
  difference[0] = 1;
  let running = 0;
  for (let tau = 1; tau < half; tau++) {
    running += difference[tau]!;
    difference[tau] = running === 0 ? 1 : (difference[tau]! * tau) / running;
  }
  const shortest = Math.max(2, Math.floor(sampleRate / MAX_FREQUENCY_HZ));
  let found: number | undefined;
  for (let tau = shortest; tau < half - 1; tau++) {
    if (difference[tau]! >= THRESHOLD) continue;
    while (tau + 1 < half - 1 && difference[tau + 1]! < difference[tau]!) tau++;
    found = tau;
    break;
  }
  if (found === undefined) {
    let deepest = shortest;
    for (let tau = shortest + 1; tau < half - 1; tau++) {
      if (difference[tau]! < difference[deepest]!) deepest = tau;
    }
    if (difference[deepest]! < FALLBACK_THRESHOLD) found = deepest;
  }
  if (found === undefined) return undefined;
  const [before, at, after] = [difference[found - 1]!, difference[found]!, difference[found + 1]!];
  const curve = before - 2 * at + after;
  const shift = curve === 0 ? 0 : (before - after) / (2 * curve);
  return sampleRate / (found + shift);
  return undefined;
}

/** Root mean square of the samples: how loud the frame is, from 0. */
function level(samples: ArrayLike<number>): number {
  let sum = 0;
  for (let i = 0; i < samples.length; i++) sum += samples[i]! * samples[i]!;
  return Math.sqrt(sum / samples.length);
}
