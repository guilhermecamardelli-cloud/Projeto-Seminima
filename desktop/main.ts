/**
 * The desktop app (US-1102, ADR-0007): the same web build in an Electron window.
 * The page gets no Node and no shell API: everything platform-specific stays behind
 * PlatformServices. The one bridge, preload.cts, offers only the system's file dialogs (US-1104).
 */
import { app, BrowserWindow, net, protocol, session } from 'electron';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { handleFileDialogs } from './dialogs.ts';
import { APP_SCHEME, APP_URL, appFileFor, isAllowedPermission, isInsideApp } from './serve.ts';

/** The web build, copied next to this file by npm run desktop:build. */
const root = path.join(import.meta.dirname, 'app');
/** Set by the CI smoke test: open, check that the app is on screen, and quit (decision 82). */
const smoke = process.env['SEMINIMA_SMOKE'] === '1';

protocol.registerSchemesAsPrivileged([
  { scheme: APP_SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

// One window: opening the app again brings it to the front.
if (!app.requestSingleInstanceLock()) app.quit();

function openWindow(): BrowserWindow {
  const window = new BrowserWindow({
    width: 1200,
    height: 860,
    minWidth: 360,
    minHeight: 600,
    show: false,
    webPreferences: {
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      preload: path.join(import.meta.dirname, 'preload.cjs'),
    },
  });
  window.once('ready-to-show', () => window.show());
  // Never to a site, never a second window (RNF-16).
  window.webContents.on('will-navigate', (event, url) => {
    if (!isInsideApp(url)) event.preventDefault();
  });
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  void window.loadURL(APP_URL);
  return window;
}

async function checkSmoke(window: BrowserWindow): Promise<void> {
  const { count: tabs, bridge } = (await window.webContents
    .executeJavaScript(`new Promise((done) => {
    const started = Date.now();
    const look = () => {
      const count = document.querySelectorAll('main [role=tab]').length;
      if (count > 0 || Date.now() - started > 20000) {
        done({ count, bridge: typeof window.electron?.openFile === 'function' });
      } else setTimeout(look, 200);
    };
    look();
  })`)) as { count: number; bridge: boolean };
  const shown = bridge ? 'yes' : 'no';
  process.stdout.write(
    `SMOKE tabs=${tabs} bridge=${shown} electron=${process.versions.electron}\n`,
  );
  app.exit(tabs > 0 && bridge ? 0 : 1);
}

void app.whenReady().then(() => {
  protocol.handle(APP_SCHEME, (request) => {
    const file = appFileFor(root, request.url);
    if (file === undefined) return new Response('Not found', { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });
  // Only the microphone, for the tuner; everything else is refused.
  session.defaultSession.setPermissionRequestHandler((_, permission, done) => {
    done(isAllowedPermission(permission));
  });
  session.defaultSession.setPermissionCheckHandler((_, permission) =>
    isAllowedPermission(permission),
  );
  handleFileDialogs();
  const window = openWindow();
  if (smoke) window.webContents.once('did-finish-load', () => void checkSmoke(window));
  app.on('second-instance', () => {
    if (window.isMinimized()) window.restore();
    window.focus();
  });
});

// On the Mac the app stays open without windows, as Mac apps do.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) openWindow();
});
