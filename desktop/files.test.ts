import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  MAX_FILE_BYTES,
  openOptions,
  parseAccept,
  parseFileToSave,
  readLastFolder,
  saveOptions,
  writeLastFolder,
} from './files.ts';

const folder = path.resolve('/Users/me/Partituras');

describe('the desktop file dialogs (US-1104)', () => {
  it('takes only a list of extensions from the page', () => {
    expect(parseAccept(['.gp', '.MusicXML'])).toEqual(['gp', 'musicxml']);
    expect(parseAccept([])).toBeUndefined();
    expect(parseAccept('.gp')).toBeUndefined();
    expect(parseAccept(['gp'])).toBeUndefined();
    expect(parseAccept(['.g/p'])).toBeUndefined();
    expect(parseAccept([1])).toBeUndefined();
  });

  it('titles the Open dialog and names its filter by what it opens', () => {
    expect(openOptions(['gp', 'gp5', 'musicxml', 'xml'])).toEqual({
      title: 'Abrir tablatura ou partitura',
      filters: [{ name: 'Guitar Pro e MusicXML', extensions: ['gp', 'gp5', 'musicxml', 'xml'] }],
    });
    expect(openOptions(['json'])).toEqual({
      title: 'Abrir arquivo',
      filters: [{ name: 'Progresso do Semínima', extensions: ['json'] }],
    });
  });

  it('saves only a plain name with some text', () => {
    const file = { name: 'seminima-progresso.json', text: '{}', type: 'application/json' };
    expect(parseFileToSave(file)).toEqual(file);
    for (const name of ['', '../x.json', 'a/b.json', 'a\\b.json', '.hidden', '..', 'C:x']) {
      expect(parseFileToSave({ ...file, name })).toBeUndefined();
    }
    expect(parseFileToSave({ ...file, text: 1 })).toBeUndefined();
    expect(parseFileToSave(null)).toBeUndefined();
    expect(parseFileToSave({ ...file, text: 'x'.repeat(MAX_FILE_BYTES + 1) })).toBeUndefined();
  });

  it('offers to save in the last folder used, filtered by the extension', () => {
    expect(saveOptions('p.json', folder)).toEqual({
      title: 'Salvar arquivo',
      defaultPath: path.join(folder, 'p.json'),
      filters: [{ name: 'Progresso do Semínima', extensions: ['json'] }],
    });
    expect(saveOptions('p', undefined)).toEqual({
      title: 'Salvar arquivo',
      defaultPath: 'p',
      filters: [],
    });
  });

  it('remembers the last folder between runs, and forgets a broken record', () => {
    expect(readLastFolder(writeLastFolder(folder))).toBe(folder);
    expect(readLastFolder(undefined)).toBeUndefined();
    expect(readLastFolder('not json')).toBeUndefined();
    expect(readLastFolder('{"lastFolder":"relative/path"}')).toBeUndefined();
  });
});
