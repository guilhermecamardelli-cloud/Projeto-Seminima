import type { PlatformServices } from '../platform.ts';
import { createFilePicker } from './file-picker.ts';
import { createLocalStorageStore } from './local-storage-store.ts';
import { createWebMicrophone } from './microphone.ts';
import { createWebMidi } from './midi.ts';

/** PlatformServices for the browser. `namespace` keeps this app's keys apart from other sites'. */
export function createWebPlatform(namespace: string): PlatformServices {
  return {
    storage: createLocalStorageStore(namespace),
    files: createFilePicker(document),
    // Older browsers, and pages not served over https, have no mediaDevices.
    microphone: createWebMicrophone(navigator.mediaDevices ?? undefined, () => new AudioContext()),
    midi: createWebMidi(webMidiAccess(navigator)),
    capabilities: { kind: 'web', nativeFileDialogs: false, midi: 'requestMIDIAccess' in navigator },
  };
}

/** navigator.requestMIDIAccess, bound, where the browser has it (US-1105). */
export function webMidiAccess(navigator: Navigator): (() => Promise<MIDIAccess>) | undefined {
  return 'requestMIDIAccess' in navigator ? () => navigator.requestMIDIAccess() : undefined;
}
