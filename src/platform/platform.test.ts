// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { createInMemoryPlatform } from './memory/index.ts';
import { createWebPlatform } from './web/index.ts';

let created = 0;

/** The same contract for every implementation; the desktop one joins this list in R3. */
describe.each([
  // A new namespace each time, so that tests do not see each other's data.
  { name: 'web', create: () => createWebPlatform(`test-${created++}`) },
  { name: 'in memory', create: () => createInMemoryPlatform() },
])('PlatformServices contract: $name', ({ create }) => {
  it('gives undefined for a key that was never set', async () => {
    const { storage } = create();
    expect(await storage.get('progress')).toBeUndefined();
  });

  it('gives back what was set', async () => {
    const { storage } = create();
    await storage.set('progress', '{"lição":"Dó♯"}');
    expect(await storage.get('progress')).toBe('{"lição":"Dó♯"}');
  });

  it('tells an empty value from a missing one', async () => {
    const { storage } = create();
    await storage.set('progress', '');
    expect(await storage.get('progress')).toBe('');
  });

  it('replaces the value of an existing key', async () => {
    const { storage } = create();
    await storage.set('progress', 'old');
    await storage.set('progress', 'new');
    expect(await storage.get('progress')).toBe('new');
  });

  it('removes only the given key', async () => {
    const { storage } = create();
    await storage.set('progress', 'a');
    await storage.set('other', 'b');
    await storage.remove('progress');
    expect(await storage.get('progress')).toBeUndefined();
    expect(await storage.get('other')).toBe('b');
  });

  it('accepts removing a key that does not exist', async () => {
    const { storage } = create();
    await expect(storage.remove('missing')).resolves.toBeUndefined();
  });

  it('is a web platform without native files or MIDI in R1', () => {
    expect(create().capabilities).toEqual({ kind: 'web', nativeFileDialogs: false, midi: false });
  });
});

describe('createInMemoryPlatform', () => {
  it('starts empty each time', async () => {
    await createInMemoryPlatform().storage.set('progress', 'a');
    expect(await createInMemoryPlatform().storage.get('progress')).toBeUndefined();
  });

  it('can simulate the desktop', () => {
    const { capabilities } = createInMemoryPlatform({ kind: 'desktop', nativeFileDialogs: true });
    expect(capabilities).toEqual({ kind: 'desktop', nativeFileDialogs: true, midi: false });
  });
});
