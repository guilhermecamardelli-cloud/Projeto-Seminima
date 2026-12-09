/** Time for the click to fall to about a third: short, so that fast tempos stay clear. */
const DECAY_SECONDS = 0.012;
/** A softened start, so that the click does not crackle. */
const ATTACK_SECONDS = 0.001;
const LENGTH_SECONDS = 0.06;

/** The sound of a metronome click: a short tone that dies away fast, like a woodblock. */
export function click(frequency: number, sampleRate: number): Float32Array<ArrayBuffer> {
  const samples = new Float32Array(Math.round(sampleRate * LENGTH_SECONDS));
  for (let index = 0; index < samples.length; index++) {
    const time = index / sampleRate;
    const attack = Math.min(1, time / ATTACK_SECONDS);
    const decay = Math.exp(-time / DECAY_SECONDS);
    samples[index] = attack * decay * Math.sin(2 * Math.PI * frequency * time);
  }
  return samples;
}
