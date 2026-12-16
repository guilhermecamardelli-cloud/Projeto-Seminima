import path from 'node:path';

/**
 * The system's Open and Save dialogs for the desktop app (US-1104, decision 90): the rules,
 * without Electron, so they can be tested. dialogs.ts shows them.
 */

/** The largest file the app reads or writes: well above any score or progress file. */
export const MAX_FILE_BYTES = 50 * 1024 * 1024;

/** What each extension is, as the dialog's filter names it. */
const KINDS: Readonly<Record<string, string>> = {
  gp: 'Guitar Pro',
  gp3: 'Guitar Pro',
  gp4: 'Guitar Pro',
  gp5: 'Guitar Pro',
  gpx: 'Guitar Pro',
  musicxml: 'MusicXML',
  xml: 'MusicXML',
  mxl: 'MusicXML',
  json: 'Progresso do Semínima',
};

const SCORE_KINDS = new Set(['Guitar Pro', 'MusicXML']);

export interface FileFilter {
  readonly name: string;
  readonly extensions: string[];
}

export interface OpenOptions {
  readonly title: string;
  readonly filters: FileFilter[];
}

/**
 * The extensions the page asked for, without the dot, or undefined when the request is not a
 * list of extensions such as ['.gp', '.xml']: the page is never trusted with anything else.
 */
export function parseAccept(accept: unknown): string[] | undefined {
  if (!Array.isArray(accept) || accept.length === 0 || accept.length > 20) return undefined;
  const extensions: string[] = [];
  for (const item of accept) {
    if (typeof item !== 'string' || !/^\.[a-z0-9]{1,10}$/i.test(item)) return undefined;
    extensions.push(item.slice(1).toLowerCase());
  }
  return extensions;
}

/** The Open dialog for these extensions: its title and one filter that names what it opens. */
export function openOptions(extensions: readonly string[]): OpenOptions {
  const kinds = [...new Set(extensions.map((extension) => KINDS[extension] ?? extension))];
  const scores = kinds.length > 0 && kinds.every((kind) => SCORE_KINDS.has(kind));
  return {
    title: scores ? 'Abrir tablatura ou partitura' : 'Abrir arquivo',
    filters: [{ name: kinds.join(' e '), extensions: [...extensions] }],
  };
}

export interface FileToSave {
  readonly name: string;
  readonly text: string;
  readonly type: string;
}

/** The file the page asks to save, or undefined when it is not one: a plain name, some text. */
export function parseFileToSave(file: unknown): FileToSave | undefined {
  if (typeof file !== 'object' || file === null) return undefined;
  const { name, text, type } = file as Record<string, unknown>;
  if (typeof name !== 'string' || typeof text !== 'string' || typeof type !== 'string') {
    return undefined;
  }
  const plain =
    name.length > 0 &&
    name.length <= 200 &&
    !/[/\\:]/.test(name) &&
    name !== '.' &&
    name !== '..' &&
    !name.startsWith('.');
  if (!plain || Buffer.byteLength(text) > MAX_FILE_BYTES) return undefined;
  return { name, text, type };
}

/** The Save dialog for this file: in the last folder used, filtered by its extension. */
export function saveOptions(
  name: string,
  folder: string | undefined,
): { title: string; defaultPath: string; filters: FileFilter[] } {
  const extension = path.extname(name).slice(1).toLowerCase();
  return {
    title: 'Salvar arquivo',
    defaultPath: folder === undefined ? name : path.join(folder, name),
    filters:
      extension === '' ? [] : [{ name: KINDS[extension] ?? extension, extensions: [extension] }],
  };
}

/** The last folder used, as kept between runs, or undefined when there is none or it is broken. */
export function readLastFolder(saved: string | undefined): string | undefined {
  if (saved === undefined) return undefined;
  try {
    const { lastFolder } = JSON.parse(saved) as { lastFolder?: unknown };
    return typeof lastFolder === 'string' && path.isAbsolute(lastFolder) ? lastFolder : undefined;
  } catch {
    return undefined;
  }
}

export function writeLastFolder(folder: string): string {
  return JSON.stringify({ lastFolder: folder });
}
