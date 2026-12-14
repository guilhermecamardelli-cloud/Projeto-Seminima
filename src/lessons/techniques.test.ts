import { describe, expect, it } from 'vitest';
import { InvalidContentError } from './errors.ts';
import { loadTechniques, parseTechnique } from './techniques.ts';

const valid = {
  id: 'vibrato',
  order: 1,
  title: 'Vibrato',
  description: 'Texto.',
  exercises: [
    {
      title: 'Nível 1',
      startBpm: 60,
      targetBpm: 80,
      steps: [{ notes: [{ string: 3, fret: 7 }], value: 'whole', technique: 'vibrato' }],
    },
  ],
};

describe('techniques (US-801)', () => {
  it('loads the five techniques of the library, in order, each with graded exercises', () => {
    const techniques = loadTechniques();
    expect(techniques.map(({ id }) => id)).toEqual([
      'alternate-picking',
      'legato',
      'slides',
      'bends',
      'vibrato',
    ]);
    for (const technique of techniques) {
      expect(technique.exercises.length).toBeGreaterThanOrEqual(3);
      for (const exercise of technique.exercises) {
        for (const step of exercise.steps) {
          for (const { string, fret } of step.notes) {
            expect(string).toBeLessThanOrEqual(6);
            expect(fret).toBeLessThanOrEqual(19);
          }
        }
      }
    }
  });

  it('refuses a technique the app does not know, a slower target or another file name', () => {
    const path = 'content/techniques/vibrato.json';
    expect(parseTechnique(path, valid).exercises[0]!.steps[0]!.technique).toBe('vibrato');
    const step = { notes: [], value: 'whole', technique: 'tapping' };
    const exercise = { ...valid.exercises[0]!, steps: [step] };
    expect(() => parseTechnique(path, { ...valid, exercises: [exercise] })).toThrow(
      InvalidContentError,
    );
    const slower = { ...valid.exercises[0]!, startBpm: 90 };
    expect(() => parseTechnique(path, { ...valid, exercises: [slower] })).toThrow(/startBpm/);
    expect(() => parseTechnique('content/techniques/other.json', valid)).toThrow(/file name/);
  });
});
