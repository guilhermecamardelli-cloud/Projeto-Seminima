import { describe, expect, it } from 'vitest';
import type { NoteSequence } from '../core/sequence/index.ts';
import { createInMemoryPlatform } from '../platform/memory/index.ts';
import {
  completeLesson,
  createProgressRepository,
  deleteSequence,
  EMPTY_PROGRESS,
  MAX_SEQUENCE_NAME,
  readSequences,
  renameSequence,
  replaceSequenceSteps,
  saveSequence,
  sequenceName,
} from './index.ts';

const d5: NoteSequence = [
  {
    notes: [
      { string: 5, fret: 5 },
      { string: 4, fret: 7 },
    ],
    value: 'quarter',
  },
  { notes: [], value: 'half' },
];
const e: NoteSequence = [{ notes: [{ string: 6, fret: 0 }], value: 'whole' }];

const two = saveSequence(saveSequence(EMPTY_PROGRESS, 'a', 'Riff em Ré', d5), 'b', 'Mi', e);

describe('saved sequences (US-311)', () => {
  it('starts with none', () => {
    expect(readSequences(EMPTY_PROGRESS)).toEqual([]);
  });

  it('keeps each one with its name and steps, in the order they were saved', () => {
    expect(readSequences(two)).toEqual([
      { id: 'a', name: 'Riff em Ré', steps: d5 },
      { id: 'b', name: 'Mi', steps: e },
    ]);
  });

  it('takes the spaces around a name away, and refuses a name that is not one', () => {
    expect(sequenceName('  Riff  ')).toBe('Riff');
    expect(sequenceName('   ')).toBeUndefined();
    expect(sequenceName('x'.repeat(MAX_SEQUENCE_NAME))).toHaveLength(MAX_SEQUENCE_NAME);
    expect(sequenceName('x'.repeat(MAX_SEQUENCE_NAME + 1))).toBeUndefined();
    expect(readSequences(saveSequence(EMPTY_PROGRESS, 'a', ' Riff ', d5))[0]!.name).toBe('Riff');
    expect(() => saveSequence(EMPTY_PROGRESS, 'a', ' ', d5)).toThrow(RangeError);
    expect(() => renameSequence(two, 'a', '')).toThrow(RangeError);
  });

  it('renames one and keeps the other', () => {
    expect(readSequences(renameSequence(two, 'b', 'Mi grave')).map(({ name }) => name)).toEqual([
      'Riff em Ré',
      'Mi grave',
    ]);
  });

  it('puts new steps in a saved one', () => {
    expect(readSequences(replaceSequenceSteps(two, 'a', e))[0]!.steps).toEqual(e);
  });

  it('deletes one', () => {
    expect(readSequences(deleteSequence(two, 'a')).map(({ id }) => id)).toEqual(['b']);
  });

  it('changes nothing for one that is not there any more', () => {
    expect(deleteSequence(two, 'z')).toBe(two);
    expect(renameSequence(two, 'z', 'Outro')).toBe(two);
    expect(replaceSequenceSteps(two, 'z', e)).toBe(two);
  });

  it('keeps the other changes of the progress', () => {
    const progress = saveSequence(completeLesson(EMPTY_PROGRESS, 'x', '2026-12-13'), 'a', 'R', d5);
    expect(progress.completedLessons).toEqual(['x']);
  });
});

describe('saved sequences on the device', () => {
  function setup() {
    const { storage } = createInMemoryPlatform();
    return { storage, repository: createProgressRepository(storage) };
  }

  it('are there when the app opens again', async () => {
    const { repository } = setup();
    await repository.save(two);
    expect(readSequences(await repository.load())).toEqual(readSequences(two));
  });

  it('skip one that cannot be read, without losing the others or the progress', async () => {
    const { storage, repository } = setup();
    const broken = { id: 'c', name: 'Quebrada', steps: [{ notes: 'muitas', value: 'quarter' }] };
    const saved = {
      ...completeLesson(EMPTY_PROGRESS, 'beginner-intervals', '2026-12-13'),
      sequences: [readSequences(two)[0], broken, 42, readSequences(two)[1]],
    };
    await storage.set('progress', JSON.stringify(saved));
    const progress = await repository.load();
    expect(progress.completedLessons).toEqual(['beginner-intervals']);
    expect(readSequences(progress).map(({ id }) => id)).toEqual(['a', 'b']);

    // Saving again keeps it, for a version that can read it.
    await repository.save(renameSequence(deleteSequence(progress, 'b'), 'a', 'Riff'));
    const again = JSON.parse((await storage.get('progress'))!) as typeof saved;
    expect(again.sequences).toEqual([{ id: 'a', name: 'Riff', steps: d5 }, broken, 42]);
  });

  it('start again when the list itself is damaged, and keep the progress', async () => {
    const { storage, repository } = setup();
    const saved = { ...completeLesson(EMPTY_PROGRESS, 'x', '2026-12-13'), sequences: 'nada' };
    await storage.set('progress', JSON.stringify(saved));
    const progress = await repository.load();
    expect(readSequences(progress)).toEqual([]);
    expect(progress.completedLessons).toEqual(['x']);
  });

  it('keep the fields that a later version adds to a sequence', () => {
    const progress = { ...EMPTY_PROGRESS, sequences: [{ id: 'a', name: 'R', steps: e, bpm: 90 }] };
    expect(readSequences(renameSequence(progress, 'a', 'S'))[0]).toEqual({
      id: 'a',
      name: 'S',
      steps: e,
      bpm: 90,
    });
  });
});
