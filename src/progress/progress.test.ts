import { describe, expect, it } from 'vitest';
import { StorageError, type KeyValueStore } from '../platform/index.ts';
import { createInMemoryPlatform } from '../platform/memory/index.ts';
import {
  changeSettings,
  completeLesson,
  createProgressRepository,
  EMPTY_PROGRESS,
  NewerProgressError,
  recordAnswer,
  recordGoodRound,
  startProgress,
  UnreadableProgressError,
} from './index.ts';

const TODAY = '2026-12-04';

describe('the changes to the progress', () => {
  it('concludes a lesson once', () => {
    const once = completeLesson(EMPTY_PROGRESS, 'beginner-intervals', TODAY);
    expect(once.completedLessons).toEqual(['beginner-intervals']);
    expect(completeLesson(once, 'beginner-intervals', TODAY)).toBe(once);
  });

  it('counts the answers of each exercise type', () => {
    let progress = recordAnswer(EMPTY_PROGRESS, 'find-note', true, TODAY);
    progress = recordAnswer(progress, 'find-note', false, TODAY);
    progress = recordAnswer(progress, 'identify-scale', false, TODAY);
    expect(progress.exerciseStats).toEqual({
      'find-note': { attempts: 2, correct: 1 },
      'identify-scale': { attempts: 1, correct: 0 },
    });
  });

  it('keeps the best tempo of each drill', () => {
    let progress = recordGoodRound(EMPTY_PROGRESS, 'C-major-eighth', 80);
    progress = recordGoodRound(progress, 'C-major-eighth', 65);
    progress = recordGoodRound(progress, 'A-blues-eighth', 60);
    expect(progress.bestBpm).toEqual({ 'C-major-eighth': 80, 'A-blues-eighth': 60 });
    expect(recordGoodRound(progress, 'C-major-eighth', 85).bestBpm?.['C-major-eighth']).toBe(85);
  });

  it('changes one setting and keeps the others', () => {
    const progress = changeSettings(EMPTY_PROGRESS, { theme: 'wood', volume: 0.5 });
    expect(changeSettings(progress, { volume: 0 }).settings).toEqual({ theme: 'wood', volume: 0 });
  });
});

function setup() {
  const { storage } = createInMemoryPlatform();
  return { storage, repository: createProgressRepository(storage) };
}

describe('ProgressRepository', () => {
  it('is empty before anything is saved', async () => {
    expect(await setup().repository.load()).toEqual(EMPTY_PROGRESS);
  });

  it('gives back everything that was saved, settings included', async () => {
    const { storage, repository } = setup();
    let progress = completeLesson(EMPTY_PROGRESS, 'beginner-intervals', TODAY);
    progress = recordAnswer(progress, 'find-note', true, TODAY);
    progress = recordGoodRound(progress, 'C-major-eighth', 80);
    progress = changeSettings(progress, {
      notationStyle: 'solfege',
      instrumentId: 'classical-nylon-standard',
      volume: 0.35,
      theme: 'wood',
    });
    await repository.save(progress);
    expect(await createProgressRepository(storage).load()).toEqual(progress);
  });

  it('keeps the fields that it does not know', async () => {
    const { storage, repository } = setup();
    const saved = { ...EMPTY_PROGRESS, achievements: ['first-week'] };
    await storage.set('progress', JSON.stringify(saved));
    await repository.save(completeLesson(await repository.load(), 'a', TODAY));
    expect(await repository.load()).toMatchObject({ achievements: ['first-week'] });
  });

  it('drops only a setting with an unknown value', async () => {
    const { storage, repository } = setup();
    const settings = { theme: 'neon', volume: 7, notationStyle: 'solfege' };
    const saved = { ...EMPTY_PROGRESS, completedLessons: ['a'], settings };
    await storage.set('progress', JSON.stringify(saved));
    const progress = await repository.load();
    expect(progress.completedLessons).toEqual(['a']);
    expect(progress.settings.theme).toBeUndefined();
    expect(progress.settings.volume).toBeUndefined();
    expect(progress.settings.notationStyle).toBe('solfege');
  });

  it('keeps the lessons when the streak and the score are damaged', async () => {
    const { storage, repository } = setup();
    const damaged = { streak: { current: 4, lastDay: 'yesterday' }, score: { total: -1 } };
    const saved = { ...EMPTY_PROGRESS, completedLessons: ['a'], ...damaged };
    await storage.set('progress', JSON.stringify(saved));
    const progress = await repository.load();
    expect(progress.completedLessons).toEqual(['a']);
    expect(progress.streak).toBeUndefined();
    expect(progress.score).toBeUndefined();
  });

  it.each(['{"schemaVersion":1', '{"schemaVersion":1}', 'null', '{}'])(
    'moves unreadable data to a backup and then starts again: %s',
    async (text) => {
      const { storage, repository } = setup();
      await storage.set('progress', text);
      await expect(repository.load()).rejects.toThrow(UnreadableProgressError);
      expect(await storage.get('progress-backup')).toBe(text);
      expect(await repository.load()).toEqual(EMPTY_PROGRESS);
    },
  );

  it('does not touch what a newer version saved', async () => {
    const { storage, repository } = setup();
    await storage.set('progress', '{"schemaVersion":2}');
    await expect(repository.load()).rejects.toThrow(NewerProgressError);
    expect(await storage.get('progress')).toBe('{"schemaVersion":2}');
  });
});

describe('startProgress', () => {
  it('opens with what was saved', async () => {
    const { repository } = setup();
    await repository.save(completeLesson(EMPTY_PROGRESS, 'a', TODAY));
    const start = await startProgress(repository);
    expect(start.problem).toBeUndefined();
    expect(start.progress.completedLessons).toEqual(['a']);
  });

  it.each([
    ['unreadable', 'oops'],
    ['newer', '{"schemaVersion":2}'],
  ])('opens empty, saying that the data is %s', async (problem, text) => {
    const { storage, repository } = setup();
    await storage.set('progress', text);
    expect(await startProgress(repository)).toEqual({ progress: EMPTY_PROGRESS, problem });
  });

  it('opens empty when the storage is blocked', async () => {
    const refuse = () => Promise.reject(new StorageError('Blocked'));
    const blocked: KeyValueStore = { get: refuse, set: refuse, remove: refuse };
    expect(await startProgress(createProgressRepository(blocked))).toEqual({
      progress: EMPTY_PROGRESS,
      problem: 'blocked',
    });
  });
});
