import { describe, expect, it } from 'vitest';
import { parsePitch, pitchToFrequency } from '../../core/pitch/index.ts';
import { pluck } from './pluck.ts';

const CENTS_PER_OCTAVE = 1200;

/** How strong a frequency is in the samples. */
function strength(samples: Float32Array, frequency: number, sampleRate: number): number {
  let real = 0;
  let imaginary = 0;
  samples.forEach((sample, index) => {
    // A window that is zero at both ends, for a clean peak.
    const window = Math.sin((Math.PI * index) / samples.length) ** 2;
    const angle = (2 * Math.PI * frequency * index) / sampleRate;
    real += sample * window * Math.cos(angle);
    imaginary += sample * window * Math.sin(angle);
  });
  return Math.hypot(real, imaginary);
}

/** Distance from the expected frequency to the strongest one around it. */
function centsOff(frequency: number, sampleRate: number): number {
  const samples = pluck(frequency, sampleRate, 1);
  const candidates = Array.from({ length: 41 }, (_, index) => index * 2 - 40);
  const strengths = candidates.map((cents) =>
    strength(samples, frequency * 2 ** (cents / CENTS_PER_OCTAVE), sampleRate),
  );
  return candidates[strengths.indexOf(Math.max(...strengths))]!;
}

function loudness(samples: Float32Array): number {
  return Math.sqrt(samples.reduce((sum, sample) => sum + sample ** 2, 0) / samples.length);
}

describe('pluck', () => {
  it.each(['E2', 'A2', 'F#3', 'E4', 'C#5', 'A#5', 'D6'])('is in tune at %s', (pitch) => {
    const frequency = pitchToFrequency(parsePitch(pitch));
    expect(Math.abs(centsOff(frequency, 44100))).toBeLessThanOrEqual(4);
    expect(Math.abs(centsOff(frequency, 48000))).toBeLessThanOrEqual(4);
  });

  it.each(['E2', 'A2', 'D3', 'G3', 'B3', 'E4', 'A4'])(
    'has the note itself as the strongest part at %s',
    (pitch) => {
      const frequency = pitchToFrequency(parsePitch(pitch));
      const samples = pluck(frequency, 44100, 1);
      const [first, ...harmonics] = [1, 2, 3, 4, 5].map((number) =>
        strength(samples, frequency * number, 44100),
      );
      expect(first).toBeGreaterThan(Math.max(...harmonics));
    },
  );

  it('lasts as long as asked, stays in range and ends in silence', () => {
    const samples = pluck(110, 44100, 2);
    expect(samples).toHaveLength(88200);
    expect(samples.every((sample) => Math.abs(sample) <= 1)).toBe(true);
    expect(samples.at(-1)).toBeCloseTo(0);
  });

  it('fades like a string', () => {
    const samples = pluck(220, 44100, 2);
    const start = loudness(samples.subarray(0, 4410));
    const later = loudness(samples.subarray(44100, 48510));
    expect(later).toBeLessThan(start / 2);
    expect(later).toBeGreaterThan(start / 100);
  });

  it('always gives the same sound for the same note', () => {
    expect(pluck(330, 44100, 0.1)).toEqual(pluck(330, 44100, 0.1));
  });
});
