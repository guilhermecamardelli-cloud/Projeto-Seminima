import { z } from 'zod';
import type { KeyValueStore } from '../platform/index.ts';
import { EMPTY_PROGRESS, progressSchema, SCHEMA_VERSION, type Progress } from './progress.ts';

const KEY = 'progress';
/** What was saved when it could not be read, so that it is not lost. */
const BACKUP_KEY = 'progress-backup';

/** Where the progress lives (Repository). A backend could replace it without changing the app. */
export interface ProgressRepository {
  /**
   * Empty when nothing was saved. Rejects with StorageError when the storage is blocked, and
   * with UnreadableProgressError or NewerProgressError when the saved data is of no use.
   */
  load(): Promise<Progress>;
  save(progress: Progress): Promise<void>;
}

/** The saved data is damaged. It went to a backup, and the next load starts from nothing. */
export class UnreadableProgressError extends Error {
  override readonly name = 'UnreadableProgressError';
}

/** A newer version of the app saved it. It stays as it is: this version must not touch it. */
export class NewerProgressError extends Error {
  override readonly name = 'NewerProgressError';
}

export function createProgressRepository(storage: KeyValueStore): ProgressRepository {
  return {
    async load() {
      const text = await storage.get(KEY);
      if (text === undefined) return EMPTY_PROGRESS;
      const data = parseJson(text);
      if (isNewer(data)) throw new NewerProgressError('Saved by a newer version of the app');
      const result = progressSchema.safeParse(data);
      if (result.success) return result.data;
      await storage.set(BACKUP_KEY, text);
      await storage.remove(KEY);
      throw new UnreadableProgressError(z.prettifyError(result.error));
    },

    save: (progress) => storage.set(KEY, JSON.stringify(progress)),
  };
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function isNewer(data: unknown): boolean {
  const version = z.object({ schemaVersion: z.number() }).safeParse(data);
  return version.success && version.data.schemaVersion > SCHEMA_VERSION;
}
