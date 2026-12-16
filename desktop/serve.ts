import path from 'node:path';

/** The scheme the desktop app is served from: a real origin, unlike file:// (SP-04). */
export const APP_SCHEME = 'app';
/** The host part of the app's address: app://seminima/. */
export const APP_HOST = 'seminima';
export const APP_URL = `${APP_SCHEME}://${APP_HOST}/`;

/**
 * The file inside `root` that an app:// address asks for, or undefined when it asks for
 * anything outside the app or from another host. "/" is index.html.
 */
export function appFileFor(root: string, url: string): string | undefined {
  let address: URL;
  try {
    address = new URL(url);
  } catch {
    return undefined;
  }
  if (address.protocol !== `${APP_SCHEME}:` || address.host !== APP_HOST) return undefined;
  const wanted = address.pathname === '/' ? '/index.html' : decodeURIComponent(address.pathname);
  const file = path.resolve(root, `.${wanted}`);
  return file === root || file.startsWith(root + path.sep) ? file : undefined;
}

/** Whether the app may go to this address: only inside itself, never to a site (RNF-16). */
export function isInsideApp(url: string): boolean {
  return url.startsWith(APP_URL);
}

/** The permissions the app asks for: the microphone, for the tuner (US-405), and MIDI (US-1105). */
export function isAllowedPermission(permission: string): boolean {
  return permission === 'media' || permission === 'midi';
}
