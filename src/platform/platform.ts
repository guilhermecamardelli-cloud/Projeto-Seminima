/**
 * Everything the app needs from the environment it runs in (ADR-0007).
 * The entry point picks one implementation and hands it to the modules that need it.
 * MIDI (US-1105) joins when the story that uses it arrives.
 */
export interface PlatformServices {
  readonly storage: KeyValueStore;
  readonly files: FileService;
  readonly capabilities: Capabilities;
}

/** A file the user chose, read whole. It never leaves the device (US-703). */
export interface PickedFile {
  readonly name: string;
  readonly bytes: Uint8Array;
}

/**
 * Files the user opens (US-703). On the web it is the browser's file picker; the desktop
 * implementation (US-1104) will use the system's dialog.
 */
export interface FileService {
  /**
   * Asks the user for a file. `accept` lists the extensions offered, such as '.gp'.
   * Resolves to undefined when the user cancels.
   */
  open(accept: readonly string[]): Promise<PickedFile | undefined>;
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
