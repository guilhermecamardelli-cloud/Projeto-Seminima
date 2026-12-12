import { describe, expect, it } from 'vitest';
import { parseNote } from '../core/pitch/index.ts';
import { metronomeDrill, type MetronomeDrillParams } from './metronome-drill.ts';

const drill: MetronomeDrillParams = {
  root: parseNote('C'),
  scale: 'major',
  value: 'eighth',
  startBpm: 60,
  step: 5,
};

describe('metronomeDrill', () => {
  it('starts at the first tempo, with a measure to count', () => {
    expect(metronomeDrill.firstRound(drill)).toEqual({
      bpm: 60,
      timeSignature: '4/4',
      countInMeasures: 1,
      measures: 2,
    });
  });

  it.each([
    // 15 notes: 15, 7.5 and 3.75 beats. 11 notes: 11, 5.5 and 2.75 beats.
    ['major', 'quarter', 4],
    ['major', 'eighth', 2],
    ['major', 'sixteenth', 1],
    ['minor-pentatonic', 'quarter', 3],
    ['minor-pentatonic', 'eighth', 2],
    ['minor-pentatonic', 'sixteenth', 1],
  ] as const)('fits the %s scale in %s notes into %i measures', (scale, value, measures) => {
    expect(metronomeDrill.firstRound({ ...drill, scale, value }).measures).toBe(measures);
  });

  it('gets faster by the step after a good round', () => {
    const first = metronomeDrill.firstRound(drill);
    const second = metronomeDrill.nextRound(drill, first, true)!;
    expect(second).toEqual({ ...first, bpm: 65 });
    expect(metronomeDrill.nextRound(drill, second, true)?.bpm).toBe(70);
  });

  it('is over after a round that did not go well', () => {
    const first = metronomeDrill.firstRound(drill);
    expect(metronomeDrill.nextRound(drill, first, false)).toBeUndefined();
  });

  it('goes up to the fastest tempo of the metronome, and is over there', () => {
    const fast = metronomeDrill.firstRound({ ...drill, startBpm: 238 });
    const fastest = metronomeDrill.nextRound(drill, fast, true)!;
    expect(fastest.bpm).toBe(240);
    expect(metronomeDrill.nextRound(drill, fastest, true)).toBeUndefined();
  });

  it('names the record by what is played, not by the tempo', () => {
    expect(metronomeDrill.recordKey(drill)).toBe('C-major-eighth');
    expect(metronomeDrill.recordKey({ ...drill, startBpm: 90 })).toBe('C-major-eighth');
    expect(metronomeDrill.recordKey({ ...drill, root: parseNote('Bb') })).toBe('Bb-major-eighth');
  });
});
