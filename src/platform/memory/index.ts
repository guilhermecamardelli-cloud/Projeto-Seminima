import type { Capabilities, KeyValueStore, PlatformServices } from '../platform.ts';

/**
 * PlatformServices for tests: nothing outlives the object.
 * Pass capabilities to simulate another platform, such as the desktop.
 */
export function createInMemoryPlatform(capabilities: Partial<Capabilities> = {}): PlatformServices {
  return {
    storage: createInMemoryStore(),
    capabilities: { kind: 'web', nativeFileDialogs: false, midi: false, ...capabilities },
  };
}

function createInMemoryStore(): KeyValueStore {
  const values = new Map<string, string>();
  return {
    get: (key) => Promise.resolve(values.get(key)),
    set: (key, value) => {
      values.set(key, value);
      return Promise.resolve();
    },
    remove: (key) => {
      values.delete(key);
      return Promise.resolve();
    },
  };
}
