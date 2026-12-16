import { describe, expect, it } from 'vitest';
import type { InstrumentDefinition } from '../instrument/index.ts';
import { parsePitch, pitchToString } from '../pitch/index.ts';
import {
  centsFrom,
  detectFrequency,
  steadyNote,
  nearestPitch,
  readString,
  steadyFrequency,
  tuningState,
} from './index.ts';

const RATE = 48_000;
const SIZE = 2048;

/** A plucked-string-like note: the 2nd harmonic louder than the fundamental, plus noise. */
function pluck(frequency: number, noise = 0): Float32Array {
  let seed = 7;
  const random = () => ((seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32) * 2 - 1;
  const amplitudes = [0.6, 1, 0.7, 0.5, 0.35, 0.25];
  return Float32Array.from({ length: SIZE }, (_, i) => {
    let value = 0;
    amplitudes.forEach((amplitude, h) => {
      value += amplitude * Math.sin((2 * Math.PI * frequency * (h + 1) * i) / RATE + h);
    });
    return value + noise * random();
  });
}

const guitar: InstrumentDefinition = {
  id: 'guitar',
  name: 'Guitarra',
  family: 'fretted',
  frets: 22,
  markers: [],
  strings: ['E4', 'B3', 'G3', 'D3', 'A2', 'E2'].map((open, at) => ({
    index: at + 1,
    open: parsePitch(open),
  })),
};

describe('detectFrequency (US-405, ADR-0012)', () => {
  it.each([82.41, 110, 146.83, 196, 246.94, 329.63, 659.26, 987.77])(
    'finds %f Hz within 5 cents, without jumping an octave, even with noise',
    (frequency) => {
      for (const noise of [0, 0.3]) {
        const found = detectFrequency(pluck(frequency, noise), RATE);
        expect(found).toBeDefined();
        expect(Math.abs(1200 * Math.log2(found! / frequency))).toBeLessThan(5);
      }
    },
  );

  it('finds nothing in silence, in a whisper of sound or in noise', () => {
    expect(detectFrequency(new Float32Array(SIZE), RATE)).toBeUndefined();
    expect(
      detectFrequency(
        pluck(110).map((v) => v * 0.00005),
        RATE,
      ),
    ).toBeUndefined();
    let seed = 3;
    const noise = Float32Array.from({ length: SIZE }, () => {
      seed = (seed * 1664525 + 1013904223) % 2 ** 32;
      return (seed / 2 ** 32) * 2 - 1;
    });
    expect(detectFrequency(noise, RATE)).toBeUndefined();
    expect(detectFrequency([1, -1], RATE)).toBeUndefined();
  });
});

/** A real string far from a phone: quiet, slightly inharmonic, with room noise (#119). */
function farString(frequency: number, seed: number, gain = 0.005, noise = 0.001): Float32Array {
  let state = seed;
  const random = () => ((state = (state * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32) * 2 - 1;
  const amplitudes = [0.5, 1, 0.8, 0.6, 0.5, 0.4, 0.3, 0.2];
  return Float32Array.from({ length: 4096 }, (_, i) => {
    let value = 0;
    amplitudes.forEach((amplitude, h) => {
      const n = h + 1;
      const partial = frequency * n * Math.sqrt(1 + 0.0001 * n * n);
      value += amplitude * Math.sin((2 * Math.PI * partial * i) / RATE + h * 1.3);
    });
    return gain * value + noise * random();
  });
}

describe('a real string far from the microphone (#119)', () => {
  it.each([82.41, 110, 146.83, 196, 246.94, 329.63])(
    'hears the open string at %f Hz',
    (frequency) => {
      for (let seed = 1; seed <= 4; seed++) {
        const found = detectFrequency(farString(frequency, seed), RATE);
        expect(found).toBeDefined();
        expect(Math.abs(1200 * Math.log2(found! / frequency))).toBeLessThan(10);
      }
    },
  );
});

describe('an unplugged electric guitar (#122)', () => {
  it.each([82.41, 110, 146.83, 196, 246.94, 329.63])(
    'hears the open string at %f Hz',
    (frequency) => {
      for (let seed = 1; seed <= 4; seed++) {
        const found = detectFrequency(farString(frequency, seed, 0.0005, 0.0002), RATE);
        expect(found).toBeDefined();
        expect(Math.abs(1200 * Math.log2(found! / frequency))).toBeLessThan(10);
      }
    },
  );

  it('still shows no note for room noise, quiet or loud', () => {
    for (const level of [0.0003, 0.001, 0.01]) {
      let seed = 9;
      const noise = Float32Array.from({ length: 4096 }, () => {
        seed = (seed * 1664525 + 1013904223) % 2 ** 32;
        return ((seed / 2 ** 32) * 2 - 1) * level;
      });
      expect(detectFrequency(noise, RATE)).toBeUndefined();
    }
  });
});

describe('tuning a string', () => {
  it('names the nearest pitch and the cents to it', () => {
    const { pitch, cents } = nearestPitch(445);
    expect(pitchToString(pitch)).toBe('A4');
    expect(cents).toBeCloseTo(19.56, 1);
    expect(centsFrom(220, parsePitch('A3'))).toBeCloseTo(0);
  });

  it('says low, in tune or high, with 5 cents of room', () => {
    expect([-6, -5, 0, 5, 6].map(tuningState)).toEqual([
      'low',
      'in-tune',
      'in-tune',
      'in-tune',
      'high',
    ]);
  });

  it('picks the open string nearest to what was heard, from the instrument data', () => {
    const low = readString(guitar, 80)!;
    expect([low.string.index, low.state]).toEqual([6, 'low']);
    const g = readString(guitar, 196.5)!;
    expect([g.string.index, g.state]).toEqual([3, 'in-tune']);
    expect(readString({ ...guitar, strings: [] }, 100)).toBeUndefined();
  });

  it('steadies the reading with the median of the latest frequencies (#119)', () => {
    expect(steadyFrequency([])).toBeUndefined();
    expect(steadyFrequency([110, 220, 109, 111, 55])).toBe(110);
    expect(steadyFrequency([100, 104])).toBe(102);
  });
});

describe('steadyNote (US-403)', () => {
  it('tells the note once the latest readings agree on it', () => {
    expect(steadyNote([440, 441])).toBeUndefined();
    expect(steadyNote([470, 440, 441, 439])).toBe(69);
    // The pluck starts sharp: a reading a semitone above keeps it waiting.
    expect(steadyNote([440, 466, 440])).toBeUndefined();
  });
});
