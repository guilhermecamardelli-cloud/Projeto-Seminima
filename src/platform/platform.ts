/**
 * Everything the app needs from the environment it runs in (ADR-0007).
 * The entry point picks one implementation and hands it to the modules that need it.
 * Files (US-703) and MIDI (US-1105) join when the stories that use them arrive.
 */
export interface PlatformServices {
  readonly storage: KeyValueStore;
  readonly capabilities: Capabilities;
}

/**
 * Small text storage that survives closing the app.
 * Asynchronous so that IndexedDB or a file on disk can implement it too.
 * Every method rejects with StorageError when the environment refuses the operation.
 */
export interface KeyValueStore {
  /** Resolves to undefined when the key was never set or was removed. */
  get(key: string): Promise<string | undefined>;
  set(key: string, value: string): Promise<void>;
  /** Removing a key that does not exist is not an error. */
  remove(key: string): Promise<void>;
}

/** What this platform can do. The UI reads it to show or hide features. */
export interface Capabilities {
  readonly kind: 'web' | 'desktop';
  readonly nativeFileDialogs: boolean;
  readonly midi: boolean;
}
