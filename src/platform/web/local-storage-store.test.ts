// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StorageError } from '../errors.ts';
import { createLocalStorageStore } from './local-storage-store.ts';

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('createLocalStorageStore', () => {
  it('prefixes the keys with the namespace', async () => {
    await createLocalStorageStore('seminima').set('progress', 'a');
    expect(localStorage.getItem('seminima:progress')).toBe('a');
  });

  it('does not touch the data of another site on the same origin', async () => {
    localStorage.setItem('progress', 'from another site');
    const store = createLocalStorageStore('seminima');
    expect(await store.get('progress')).toBeUndefined();
    await store.remove('progress');
    expect(localStorage.getItem('progress')).toBe('from another site');
  });

  it('keeps the data for the next time the app opens', async () => {
    await createLocalStorageStore('seminima').set('progress', 'a');
    expect(await createLocalStorageStore('seminima').get('progress')).toBe('a');
  });

  it('rejects with StorageError when storage is full', async () => {
    const cause = new DOMException('Full', 'QuotaExceededError');
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw cause;
    });
    const error: unknown = await createLocalStorageStore('seminima')
      .set('progress', 'a')
      .catch((reason: unknown) => reason);
    expect(error).toBeInstanceOf(StorageError);
    expect(error).toMatchObject({ cause, message: 'Could not write "progress" in localStorage' });
  });

  it('rejects, instead of throwing, when the browser blocks storage', async () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });
    const store = createLocalStorageStore('seminima');
    await expect(store.get('progress')).rejects.toThrow(StorageError);
    await expect(store.set('progress', 'a')).rejects.toThrow(StorageError);
    await expect(store.remove('progress')).rejects.toThrow(StorageError);
  });
});
