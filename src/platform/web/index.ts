import type { PlatformServices } from '../platform.ts';
import { createFilePicker } from './file-picker.ts';
import { createLocalStorageStore } from './local-storage-store.ts';
import { createWebMicrophone } from './microphone.ts';

/** PlatformServices for the browser. `namespace` keeps this app's keys apart from other sites'. */
export function createWebPlatform(namespace: string): PlatformServices {
  return {
    storage: createLocalStorageStore(namespace),
    files: createFilePicker(document),
    // Older browsers, and pages not served over https, have no mediaDevices.
    microphone: createWebMicrophone(navigator.mediaDevices ?? undefined, () => new AudioContext()),
    capabilities: { kind: 'web', nativeFileDialogs: false, midi: false },
  };
}
