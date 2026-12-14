import type {
  Capabilities,
  FileService,
  KeyValueStore,
  PickedFile,
  PlatformServices,
} from '../platform.ts';

/**
 * PlatformServices for tests: nothing outlives the object.
 * Pass capabilities to simulate another platform, such as the desktop.
 */
export function createInMemoryPlatform(capabilities: Partial<Capabilities> = {}): PlatformServices {
  return {
    storage: createInMemoryStore(),
    files: createInMemoryFiles([]),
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

/**
 * A FileService for tests: each open() gives the next of `files`, and undefined (the user
 * cancelled) once they are over. `asked` keeps the extensions of every call.
 */
export function createInMemoryFiles(
  files: readonly PickedFile[],
): FileService & { readonly asked: (readonly string[])[] } {
  const queue = [...files];
  const asked: (readonly string[])[] = [];
  return {
    asked,
    open: (accept) => {
      asked.push(accept);
      return Promise.resolve(queue.shift());
    },
  };
}
