import { describe, expect, it } from 'vitest';
import { EMPTY_PROGRESS, SCHEMA_VERSION, type Progress } from './progress.ts';
import {
  exportProgress,
  ImportError,
  importProgress,
  summarize,
  type ImportProblem,
} from './transfer.ts';

const bytes = (text: string) => new TextEncoder().encode(text);

const progress: Progress = {
  ...EMPTY_PROGRESS,
  completedLessons: ['m1-l1', 'm1-l2'],
  exerciseStats: {
    'find-note': { attempts: 12, correct: 10 },
    interval: { attempts: 3, correct: 1 },
  },
  bestBpm: { 'C-major-eighth': 96 },
  streak: { current: 4, lastDay: '2026-12-15' },
  score: { total: 110 },
  answersByDay: { '2026-12-15': { attempts: 15, correct: 11 } },
  bpmHistory: { 'C-major-eighth': [{ day: '2026-12-15', bpm: 96 }] },
  sequences: [],
  settings: { notationStyle: 'solfege', theme: 'wood', volume: 0.5 },
  // A field that a later version added: it travels too.
  laterField: { kept: true },
};

function problemOf(text: string): ImportProblem | undefined {
  try {
    importProgress(bytes(text));
    return undefined;
  } catch (error) {
    return error instanceof ImportError ? error.problem : undefined;
  }
}

describe('the progress file (US-1103)', () => {
  it('comes back exactly as it went, on the web or the desktop', () => {
    const file = exportProgress(progress, '2026-12-16T10:00:00.000Z');
    expect(importProgress(bytes(file))).toEqual(progress);
    expect(JSON.parse(file)).toMatchObject({
      app: 'seminima',
      kind: 'progress',
      exportedAt: '2026-12-16T10:00:00.000Z',
      progress: { schemaVersion: SCHEMA_VERSION },
    });
  });

  it('refuses what is not a progress file of this app', () => {
    expect(problemOf('not json')).toBe('not-progress');
    expect(problemOf('{"a": 1}')).toBe('not-progress');
    expect(problemOf('{"app":"other","kind":"progress","exportedAt":"x","progress":{}}')).toBe(
      'not-progress',
    );
    expect(problemOf(JSON.stringify(EMPTY_PROGRESS))).toBe('not-progress');
  });

  it('refuses a damaged progress and one from a newer version', () => {
    const envelope = (inner: unknown) =>
      JSON.stringify({ app: 'seminima', kind: 'progress', exportedAt: 'x', progress: inner });
    expect(problemOf(envelope({ schemaVersion: SCHEMA_VERSION }))).toBe('unreadable');
    expect(problemOf(envelope({ ...EMPTY_PROGRESS, schemaVersion: SCHEMA_VERSION + 1 }))).toBe(
      'newer',
    );
  });

  it('sums up lessons, points and answers to compare before replacing', () => {
    expect(summarize(progress)).toEqual({ lessons: 2, points: 110, answers: 15 });
    expect(summarize(EMPTY_PROGRESS)).toEqual({ lessons: 0, points: 0, answers: 0 });
  });
});
