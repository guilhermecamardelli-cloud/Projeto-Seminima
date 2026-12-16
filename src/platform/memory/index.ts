import type {
  Capabilities,
  FileService,
  FileToSave,
  KeyValueStore,
  Microphone,
  MicrophoneInput,
  MidiService,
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
    microphone: createInMemoryMicrophone(() => 0),
    midi: createInMemoryMidi(),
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
 * cancelled) once they are over. `asked` keeps the extensions of every call, `saved` every
 * file saved.
 */
export function createInMemoryFiles(files: readonly PickedFile[]): FileService & {
  readonly asked: (readonly string[])[];
  readonly saved: FileToSave[];
} {
  const queue = [...files];
  const asked: (readonly string[])[] = [];
  const saved: FileToSave[] = [];
  return {
    asked,
    saved,
    save: (file) => {
      saved.push(file);
      return Promise.resolve();
    },
    open: (accept) => {
      asked.push(accept);
      return Promise.resolve(queue.shift());
    },
  };
}

/**
 * A Microphone for tests: each read fills the frame from `sound(i)`, sample by sample, at
 * `sampleRate`. Pass an error to make open() reject. `state` says whether it is open now.
 */
export function createInMemoryMicrophone(
  sound: (sample: number) => number,
  options: { readonly sampleRate?: number; readonly error?: Error } = {},
): Microphone & { readonly state: { open: boolean; opened: number } } {
  const state = { open: false, opened: 0 };
  return {
    state,
    open: () => {
      if (options.error) return Promise.reject(options.error);
      state.open = true;
      state.opened += 1;
      const input: MicrophoneInput = {
        sampleRate: options.sampleRate ?? 48_000,
        read: (frame) => {
          for (let i = 0; i < frame.length; i++) frame[i] = sound(i);
        },
        close: () => {
          state.open = false;
        },
      };
      return Promise.resolve(input);
    },
  };
}

/**
 * A MidiService for tests (US-1105): `press` plays a key on the keyboards, `connect` changes
 * the keyboards connected, and `fail` makes the next open reject with that error.
 */
export function createInMemoryMidi(
  devices: readonly string[] = ['Teclado de teste'],
): MidiService & {
  press(midi: number): void;
  connect(names: readonly string[]): void;
  fail(error: Error | undefined): void;
  readonly listening: boolean;
} {
  let listeners: {
    onNote: (midi: number) => void;
    onDevices: (names: readonly string[]) => void;
  }[] = [];
  let connected = devices;
  let failure: Error | undefined;
  return {
    open(onNote, onDevices) {
      if (failure) return Promise.reject(failure);
      const listener = { onNote, onDevices };
      listeners = [...listeners, listener];
      onDevices(connected);
      return Promise.resolve({
        close() {
          listeners = listeners.filter((other) => other !== listener);
        },
      });
    },
    press(midi) {
      for (const { onNote } of listeners) onNote(midi);
    },
    connect(names) {
      connected = names;
      for (const { onDevices } of listeners) onDevices(names);
    },
    fail(error) {
      failure = error;
    },
    get listening() {
      return listeners.length > 0;
    },
  };
}
