import { StorageError } from '../errors.ts';
import type { KeyValueStore } from '../platform.ts';

/**
 * KeyValueStore over localStorage. Keys get the namespace as a prefix because every
 * GitHub Pages site of the same account shares one origin, and so one localStorage.
 */
export function createLocalStorageStore(namespace: string): KeyValueStore {
  const fullKey = (key: string) => `${namespace}:${key}`;
  return {
    get: (key) =>
      attempt(`read "${key}"`, () => window.localStorage.getItem(fullKey(key)) ?? undefined),
    set: (key, value) =>
      attempt(`write "${key}"`, () => {
        window.localStorage.setItem(fullKey(key), value);
      }),
    remove: (key) =>
      attempt(`remove "${key}"`, () => {
        window.localStorage.removeItem(fullKey(key));
      }),
  };
}

/**
 * Turns a synchronous failure into a rejection. Even reading `window.localStorage`
 * throws when the browser blocks site data, so the access stays inside `action`.
 */
function attempt<T>(description: string, action: () => T): Promise<T> {
  return new Promise((resolve, reject) => {
    try {
      resolve(action());
    } catch (cause) {
      reject(new StorageError(`Could not ${description} in localStorage`, { cause }));
    }
  });
}
