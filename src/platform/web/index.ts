import type { PlatformServices } from '../platform.ts';
import { createLocalStorageStore } from './local-storage-store.ts';

/** PlatformServices for the browser. `namespace` keeps this app's keys apart from other sites'. */
export function createWebPlatform(namespace: string): PlatformServices {
  return {
    storage: createLocalStorageStore(namespace),
    capabilities: { kind: 'web', nativeFileDialogs: false, midi: false },
  };
}
