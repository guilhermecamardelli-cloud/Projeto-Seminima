import type { FileToSave, PickedFile, PlatformServices } from '../platform.ts';
import { createLocalStorageStore } from '../web/local-storage-store.ts';
import { createWebMicrophone } from '../web/microphone.ts';
import { webMidiAccess } from '../web/index.ts';
import { createWebMidi } from '../web/midi.ts';

/**
 * What the desktop app's preload (desktop/preload.cts) puts on the window: the system's Open
 * and Save dialogs, and nothing else (US-1104, ADR-0007).
 */
export interface DesktopBridge {
  openFile(accept: readonly string[]): Promise<PickedFile | undefined>;
  saveFile(file: FileToSave): Promise<void>;
}

/** The bridge when the app runs in the desktop shell, or undefined in a browser. */
export function findDesktopBridge(window: Window): DesktopBridge | undefined {
  const bridge = (window as Window & { electron?: Partial<DesktopBridge> }).electron;
  return typeof bridge?.openFile === 'function' && typeof bridge.saveFile === 'function'
    ? (bridge as DesktopBridge)
    : undefined;
}

/**
 * PlatformServices for the desktop app. Storage and the microphone are the web ones, since the
 * window is the same Chromium; files go through the system's dialogs, with a title, a named
 * filter and the last folder used (decision 90).
 */
export function createDesktopPlatform(namespace: string, bridge: DesktopBridge): PlatformServices {
  return {
    storage: createLocalStorageStore(namespace),
    files: {
      async open(accept) {
        const picked = await bridge.openFile(accept);
        // The bytes cross the bridge as a copy; a plain Uint8Array keeps the contract exact.
        return picked === undefined
          ? undefined
          : { name: picked.name, bytes: new Uint8Array(picked.bytes) };
      },
      save: (file) => bridge.saveFile(file),
    },
    microphone: createWebMicrophone(navigator.mediaDevices ?? undefined, () => new AudioContext()),
    // Electron has Web MIDI; the shell grants it (desktop/serve.ts).
    midi: createWebMidi(webMidiAccess(navigator)),
    capabilities: { kind: 'desktop', nativeFileDialogs: true, midi: true },
  };
}
