/**
 * The bridge's page side (US-1104, ADR-0007). The page gets window.electron with only these two
 * calls, never ipcRenderer itself. A sandboxed preload must be CommonJS, hence .cts.
 * The channel names repeat dialogs.ts: a sandboxed preload cannot import it.
 */
const { contextBridge, ipcRenderer } = require('electron') as typeof import('electron');

contextBridge.exposeInMainWorld('electron', {
  openFile: (accept: readonly string[]): Promise<unknown> =>
    ipcRenderer.invoke('files:open', [...accept]),
  saveFile: (file: { name: string; text: string; type: string }): Promise<void> =>
    ipcRenderer.invoke('files:save', { name: file.name, text: file.text, type: file.type }),
});
