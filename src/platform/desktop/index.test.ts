import { describe, expect, it, vi } from 'vitest';
import { createDesktopPlatform, findDesktopBridge, type DesktopBridge } from './index.ts';

function fakeBridge() {
  const openFile = vi.fn(() => Promise.resolve({ name: 'a.gp', bytes: new Uint8Array([1, 2]) }));
  const saveFile = vi.fn(() => Promise.resolve());
  const bridge: DesktopBridge = { openFile, saveFile };
  return { bridge, openFile, saveFile };
}

describe('the desktop platform (US-1104)', () => {
  it('finds the bridge only when the desktop shell put it on the window', () => {
    const { bridge } = fakeBridge();
    expect(findDesktopBridge(Object.assign({}, { electron: bridge }) as unknown as Window)).toBe(
      bridge,
    );
    expect(findDesktopBridge({} as Window)).toBeUndefined();
    expect(findDesktopBridge({ electron: {} } as unknown as Window)).toBeUndefined();
  });

  it('opens and saves files through the system dialogs', async () => {
    const { bridge, openFile, saveFile } = fakeBridge();
    const { files, capabilities } = createDesktopPlatform('test', bridge);

    await expect(files.open(['.gp', '.xml'])).resolves.toEqual({
      name: 'a.gp',
      bytes: new Uint8Array([1, 2]),
    });
    expect(openFile).toHaveBeenCalledWith(['.gp', '.xml']);

    const file = { name: 'p.json', text: '{}', type: 'application/json' };
    await files.save(file);
    expect(saveFile).toHaveBeenCalledWith(file);
    expect(capabilities).toEqual({ kind: 'desktop', nativeFileDialogs: true, midi: false });
  });

  it('passes on a cancel', async () => {
    const bridge = { ...fakeBridge().bridge, openFile: () => Promise.resolve(undefined) };
    await expect(
      createDesktopPlatform('test', bridge).files.open(['.gp']),
    ).resolves.toBeUndefined();
  });
});
