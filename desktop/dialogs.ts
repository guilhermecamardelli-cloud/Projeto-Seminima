/**
 * The bridge's main side (US-1104, ADR-0007): the page asks, through preload.cts, for the
 * system's Open and Save dialogs; this answers with the file chosen. Only pages of the app may
 * ask, and every request is checked, since the page is never trusted with the disk.
 */
import { app, BrowserWindow, dialog, ipcMain, type IpcMainInvokeEvent } from 'electron';
import { readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  MAX_FILE_BYTES,
  openOptions,
  parseAccept,
  parseFileToSave,
  readLastFolder,
  saveOptions,
  writeLastFolder,
} from './files.ts';
import { isInsideApp } from './serve.ts';

/** The channels preload.cts calls. */
export const OPEN_FILE = 'files:open';
export const SAVE_FILE = 'files:save';

/** Where the last folder used is kept between runs (decision 90). */
function settingsFile(): string {
  return path.join(app.getPath('userData'), 'dialogs.json');
}

async function lastFolder(): Promise<string | undefined> {
  try {
    return readLastFolder(await readFile(settingsFile(), 'utf8'));
  } catch {
    return undefined;
  }
}

async function remember(file: string): Promise<void> {
  try {
    await writeFile(settingsFile(), writeLastFolder(path.dirname(file)));
  } catch {
    // Not remembering the folder is no reason to fail the open or the save.
  }
}

function windowOf(event: IpcMainInvokeEvent): BrowserWindow {
  const window = BrowserWindow.fromWebContents(event.sender);
  if (window === null || !isInsideApp(event.senderFrame?.url ?? '')) {
    throw new Error('Refused: not a page of the app.');
  }
  return window;
}

async function open(
  event: IpcMainInvokeEvent,
  accept: unknown,
): Promise<{ name: string; bytes: Uint8Array } | undefined> {
  const window = windowOf(event);
  const extensions = parseAccept(accept);
  if (extensions === undefined) throw new Error('Refused: not a list of extensions.');
  const folder = await lastFolder();
  const chosen = await dialog.showOpenDialog(window, {
    ...openOptions(extensions),
    ...(folder === undefined ? {} : { defaultPath: folder }),
    properties: ['openFile'],
  });
  const file = chosen.filePaths[0];
  if (chosen.canceled || file === undefined) return undefined;
  if ((await stat(file)).size > MAX_FILE_BYTES) throw new Error('The file is too large.');
  const bytes = await readFile(file);
  await remember(file);
  return { name: path.basename(file), bytes: new Uint8Array(bytes) };
}

async function save(event: IpcMainInvokeEvent, request: unknown): Promise<void> {
  const window = windowOf(event);
  const file = parseFileToSave(request);
  if (file === undefined) throw new Error('Refused: not a file to save.');
  const chosen = await dialog.showSaveDialog(window, saveOptions(file.name, await lastFolder()));
  if (chosen.canceled || chosen.filePath === undefined || chosen.filePath === '') return;
  await writeFile(chosen.filePath, file.text);
  await remember(chosen.filePath);
}

export function handleFileDialogs(): void {
  ipcMain.handle(OPEN_FILE, open);
  ipcMain.handle(SAVE_FILE, save);
}
