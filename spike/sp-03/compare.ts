// SP-03: YIN versus plain autocorrelation, on synthetic guitar-like notes.
// Run with: node spike/sp-03/compare.ts
const RATE = 48_000;
const SIZE = 2048; // about 43 ms of sound at 48 kHz

/** A plucked-string-like note: harmonics that fade, the fundamental weaker than the 2nd. */
function note(freq: number, noise: number, seed: number): Float32Array {
  let s = seed;
  const random = () => ((s = (s * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32) * 2 - 1;
  const out = new Float32Array(SIZE);
  const amps = [0.6, 1, 0.7, 0.5, 0.35, 0.25];
  for (let i = 0; i < SIZE; i++) {
    let v = 0;
    amps.forEach((a, h) => (v += a * Math.sin((2 * Math.PI * freq * (h + 1) * i) / RATE + h)));
    out[i] = v * Math.exp(-i / (RATE * 0.8)) + noise * random();
  }
  return out;
}

function autocorrelation(buf: Float32Array): number | undefined {
  const minLag = Math.floor(RATE / 1200);
  const maxLag = Math.floor(RATE / 60);
  let best = -Infinity;
  let bestLag = -1;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let sum = 0;
    for (let i = 0; i + lag < SIZE; i++) sum += buf[i]! * buf[i + lag]!;
    sum /= SIZE - lag;
    if (sum > best) [best, bestLag] = [sum, lag];
  }
  return bestLag > 0 ? RATE / bestLag : undefined;
}

function yin(buf: Float32Array, threshold = 0.12): number | undefined {
  const half = Math.floor(SIZE / 2);
  const d = new Float32Array(half);
  for (let tau = 1; tau < half; tau++) {
    let sum = 0;
    for (let i = 0; i < half; i++) {
      const diff = buf[i]! - buf[i + tau]!;
      sum += diff * diff;
    }
    d[tau] = sum;
  }
  let running = 0;
  d[0] = 1;
  for (let tau = 1; tau < half; tau++) {
    running += d[tau]!;
    d[tau] = (d[tau]! * tau) / (running || 1);
  }
  const minTau = Math.floor(RATE / 1200);
  for (let tau = minTau; tau < half - 1; tau++) {
    if (d[tau]! < threshold) {
      while (tau + 1 < half && d[tau + 1]! < d[tau]!) tau++;
      const [a, b, c] = [d[tau - 1]!, d[tau]!, d[tau + 1]!];
      const shift = (a - c) / (2 * (a - 2 * b + c) || 1);
      return RATE / (tau + shift);
    }
  }
  return undefined;
}

const cents = (f: number, ref: number) => 1200 * Math.log2(f / ref);
// Open strings of the guitar, a 12th-fret E and a high note.
const targets = [82.41, 110, 146.83, 196, 246.94, 329.63, 659.26, 987.77];
for (const [name, detect] of [
  ['autocorrelação', autocorrelation],
  ['YIN', yin],
] as const) {
  let ok = 0;
  let total = 0;
  let worst = 0;
  const start = performance.now();
  for (const freq of targets) {
    for (const noise of [0, 0.1, 0.3]) {
      for (let seed = 1; seed <= 5; seed++) {
        const found = detect(note(freq, noise, seed));
        total++;
        const error = found === undefined ? Infinity : Math.abs(cents(found, freq));
        if (error <= 5) ok++;
        worst = Math.max(worst, Math.min(error, 9999));
      }
    }
  }
  const ms = (performance.now() - start) / total;
  console.log(
    `${name}: ${ok}/${total} dentro de 5 cents, pior erro ${worst.toFixed(0)} cents, ${ms.toFixed(2)} ms por quadro`,
  );
}
