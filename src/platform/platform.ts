/**
 * Everything the app needs from the environment it runs in (ADR-0007).
 * The entry point picks one implementation and hands it to the modules that need it.
 * MIDI (US-1105) joins when the story that uses it arrives.
 */
export interface PlatformServices {
  readonly storage: KeyValueStore;
  readonly files: FileService;
  readonly microphone: Microphone;
  readonly capabilities: Capabilities;
}

/**
 * The microphone, for the tuner (US-405, ADR-0012). It is open only while something reads it,
 * and the sound only passes through memory: nothing is recorded or sent.
 */
export interface Microphone {
  /**
   * Asks for the microphone. Rejects with MicrophoneError when there is none or it is refused.
   * Call it in the handler of the user's tap: browsers only start sound inside a gesture (#119).
   */
  open(): Promise<MicrophoneInput>;
}

export interface MicrophoneInput {
  readonly sampleRate: number;
  /** Fills `frame` with the latest samples heard, as many as it holds, from -1 to 1. */
  read(frame: Float32Array<ArrayBuffer>): void;
  /** Turns the microphone off. Calling it twice is not an error. */
  close(): void;
}

/** A file the user chose, read whole. It never leaves the device (US-703). */
export interface PickedFile {
  readonly name: string;
  readonly bytes: Uint8Array;
}

/** A file the app hands to the user to keep, such as the progress (US-1103). */
export interface FileToSave {
  /** The suggested name, such as "seminima-progresso-2026-12-16.json". */
  readonly name: string;
  readonly text: string;
  /** The media type, such as "application/json". */
  readonly type: string;
}

/**
 * Files the user opens (US-703) and saves (US-1103). On the web it is the browser's file
 * picker and download; the desktop implementation (US-1104) will use the system's dialogs.
 */
export interface FileService {
  /**
   * Asks the user for a file. `accept` lists the extensions offered, such as '.gp'.
   * Resolves to undefined when the user cancels.
   */
  open(accept: readonly string[]): Promise<PickedFile | undefined>;
  /** Hands the file to the user: where it goes is theirs to choose. It never leaves the device. */
  save(file: FileToSave): Promise<void>;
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
