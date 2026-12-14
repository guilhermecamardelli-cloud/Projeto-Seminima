import type { PlatformServices } from '../platform.ts';
import { createFilePicker } from './file-picker.ts';
import { createLocalStorageStore } from './local-storage-store.ts';

/** PlatformServices for the browser. `namespace` keeps this app's keys apart from other sites'. */
export function createWebPlatform(namespace: string): PlatformServices {
  return {
    storage: createLocalStorageStore(namespace),
    files: createFilePicker(document),
    capabilities: { kind: 'web', nativeFileDialogs: false, midi: false },
  };
}
