// SP-04: the same web build in an Electron window. Throwaway prototype.
const { app, BrowserWindow, protocol, net, session } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const measure = process.env.SPIKE_MEASURE === '1';
if (measure && process.env.SPIKE_WAV) {
  app.commandLine.appendSwitch('use-fake-ui-for-media-stream');
  app.commandLine.appendSwitch('use-fake-device-for-media-stream');
  app.commandLine.appendSwitch('use-file-for-fake-audio-capture', process.env.SPIKE_WAV);
}

// The app is served from app://seminima/, not file://, so that it has a real origin.
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);
const root = path.join(__dirname, 'app');
const started = Date.now();

app.whenReady().then(async () => {
  protocol.handle('app', (request) => {
    const { pathname } = new URL(request.url);
    const file = path.join(root, decodeURIComponent(pathname === '/' ? '/index.html' : pathname));
    if (!file.startsWith(root)) return new Response('no', { status: 403 });
    return net.fetch(pathToFileURL(file).toString());
  });
  // Only the microphone, for the tuner; everything else is refused.
  session.defaultSession.setPermissionRequestHandler((_, permission, done) =>
    done(permission === 'media'),
  );
  const window = new BrowserWindow({
    width: 1100,
    height: 800,
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  // No navigation to other sites.
  window.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('app://')) event.preventDefault();
  });
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  await window.loadURL('app://seminima/');
  if (!measure) return;
  const loaded = Date.now() - started;
  const result = await window.webContents.executeJavaScript(
    `(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let i = 0; i < 50 && !document.querySelector('main'); i++) await wait(100);
    const audio = new AudioContext();
    const out = { baseLatencyMs: audio.baseLatency * 1000, outputLatencyMs: audio.outputLatency * 1000, sampleRate: audio.sampleRate };
    out.midi = typeof navigator.requestMIDIAccess === 'function';
    out.serviceWorker = 'serviceWorker' in navigator;
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      const c = new AudioContext(); const a = c.createAnalyser(); c.createMediaStreamSource(s).connect(a);
      await wait(1000);
      const f = new Float32Array(2048); a.getFloatTimeDomainData(f);
      out.probe = { label: s.getAudioTracks()[0].label, state: c.state, max: Math.max(...f) };
      s.getTracks().forEach((t) => t.stop()); c.close();
    } catch (e) { out.probe = String(e); }
    const tuner = [...document.querySelectorAll('section')].find((s) => s.textContent.includes('Afinador'));
    [...tuner.querySelectorAll('button')].find((b) => b.textContent === 'Ligar').click();
    await wait(2500);
    out.tuner = tuner.innerText.replace(/\\n+/g, ' | ');
    out.tabs = document.querySelectorAll('[role=tab]').length;
    return out;
  })()`,
    true,
  );
  const memory = (await app.getAppMetrics()).reduce((sum, p) => sum + p.memory.workingSetSize, 0);
  console.log(
    'SPIKE',
    JSON.stringify({
      shell: 'electron',
      version: process.versions.electron,
      loadedMs: loaded,
      memoryMB: Math.round(memory / 1024),
      ...result,
    }),
  );
  app.quit();
});
