import { describe, expect, it } from 'vitest';
import { click } from './click.ts';

const SAMPLE_RATE = 48000;

function peak(samples: Float32Array): number {
  return samples.reduce((highest, sample) => Math.max(highest, Math.abs(sample)), 0);
}

describe('click', () => {
  const samples = click(1000, SAMPLE_RATE);

  it('is short enough for sixteenths at 240 BPM', () => {
    expect(samples.length / SAMPLE_RATE).toBeLessThanOrEqual(60 / 240 / 4);
  });

  it('starts and ends at silence, so that it does not crackle', () => {
    expect(samples[0]).toBe(0);
    expect(Math.abs(samples.at(-1)!)).toBeLessThan(0.01);
  });

  it('is loudest at the start and dies away', () => {
    const third = Math.floor(samples.length / 3);
    expect(peak(samples.subarray(0, third))).toBeGreaterThan(0.8);
    expect(peak(samples.subarray(third))).toBeLessThan(0.25);
    expect(peak(samples)).toBeLessThanOrEqual(1);
  });

  it('has the asked pitch', () => {
    const crossings = samples.filter(
      (sample, index) => index > 0 && Math.sign(sample) !== Math.sign(samples[index - 1]!),
    ).length;
    expect(crossings / 2 / (samples.length / SAMPLE_RATE)).toBeCloseTo(1000, -1);
  });
});
