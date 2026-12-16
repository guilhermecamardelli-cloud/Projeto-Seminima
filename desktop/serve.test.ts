import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { appFileFor, isAllowedPermission, isInsideApp } from './serve.ts';

const root = path.resolve('/app/files');

describe('the desktop shell (US-1102)', () => {
  it('serves the files of the app, with index.html at the root', () => {
    expect(appFileFor(root, 'app://seminima/')).toBe(path.join(root, 'index.html'));
    expect(appFileFor(root, 'app://seminima/assets/index-1.js')).toBe(
      path.join(root, 'assets', 'index-1.js'),
    );
    expect(appFileFor(root, 'app://seminima/assets/a%20b.js')).toBe(
      path.join(root, 'assets', 'a b.js'),
    );
  });

  it('serves nothing outside the app, from another host or another scheme', () => {
    expect(appFileFor(root, 'app://seminima/../secret.txt')).toBe(path.join(root, 'secret.txt'));
    // The address parser already folds dot segments back inside the app.
    expect(appFileFor(root, 'app://seminima/%2e%2e/%2e%2e/etc/passwd')).toBe(
      path.join(root, 'etc', 'passwd'),
    );
    // A slash hidden as %2f is only seen after decoding: refused.
    expect(appFileFor(root, 'app://seminima/..%2f..%2fsecret.txt')).toBeUndefined();
    expect(appFileFor(root, 'app://other/index.html')).toBeUndefined();
    expect(appFileFor(root, 'https://seminima/index.html')).toBeUndefined();
    expect(appFileFor(root, 'not a url')).toBeUndefined();
  });

  it('stays inside the app and only allows the microphone', () => {
    expect(isInsideApp('app://seminima/#lessons')).toBe(true);
    expect(isInsideApp('https://example.com/')).toBe(false);
    expect(isAllowedPermission('media')).toBe(true);
    // US-1105: the keys of a MIDI keyboard, but not SysEx, which can rewrite the device.
    expect(isAllowedPermission('midi')).toBe(true);
    expect(['geolocation', 'notifications', 'midiSysex'].some(isAllowedPermission)).toBe(false);
  });
});
