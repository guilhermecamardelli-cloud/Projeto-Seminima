// SP-04: what the shell's web engine offers the app. Posts to a local listener in CI.
(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let i = 0; i < 100 && !document.querySelector('main'); i++) await wait(100);
  const out = { loadedMs: Math.round(performance.now()), userAgent: navigator.userAgent };
  out.appShown = !!document.querySelector('main') && document.querySelectorAll('[role=tab]').length;
  try {
    const audio = new AudioContext();
    out.audio = {
      state: audio.state,
      baseLatencyMs: (audio.baseLatency ?? -1) * 1000,
      sampleRate: audio.sampleRate,
    };
    audio.close();
  } catch (e) {
    out.audio = String(e);
  }
  out.webMidi = typeof navigator.requestMIDIAccess === 'function';
  out.getUserMedia = typeof navigator.mediaDevices?.getUserMedia === 'function';
  out.serviceWorker = 'serviceWorker' in navigator;
  out.indexedDB = typeof indexedDB !== 'undefined';
  out.localStorage = (() => {
    try {
      localStorage.setItem('x', '1');
      return true;
    } catch {
      return false;
    }
  })();
  out.errors = window.__errors;
  out.body = document.body.innerText.slice(0, 200);
  out.memoryMB = performance.memory
    ? Math.round(performance.memory.usedJSHeapSize / 1048576)
    : null;
  try {
    await fetch('http://127.0.0.1:8765/', { method: 'POST', body: JSON.stringify(out) });
  } catch {}
})();
