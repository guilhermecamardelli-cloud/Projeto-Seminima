import { describe, expect, it, vi } from 'vitest';
import { parsePitch } from '../../core/pitch/index.ts';
import { DEFAULT_VOLUME } from '../audio-engine.ts';
import { createWebAudioEngine } from './web-audio-engine.ts';

function fakeGain() {
  return {
    gain: { value: 1, setTargetAtTime: vi.fn(), cancelScheduledValues: vi.fn() },
    connect: vi.fn((next: unknown) => next),
  };
}

function fakeSource() {
  return {
    buffer: null as unknown,
    onended: null as (() => void) | null,
    connect: vi.fn((next: unknown) => next),
    start: vi.fn<(time: number) => void>(),
    stop: vi.fn<(time: number) => void>(),
  };
}

/** Keeps what the function makes, in order. */
function recorded<Made>(make: () => Made) {
  const made: Made[] = [];
  const create = () => {
    const item = make();
    made.push(item);
    return item;
  };
  return { made, create };
}

/** Records what the engine asks for, with a clock that only moves when the test says so. */
function fakeContext() {
  const { made: gains, create: createGain } = recorded(fakeGain);
  const { made: sources, create: createBufferSource } = recorded(fakeSource);
  const context = {
    state: 'suspended',
    currentTime: 10,
    sampleRate: 8000,
    destination: {},
    resume: vi.fn(() => Promise.resolve()),
    createGain,
    createBufferSource,
    createBuffer: vi.fn(() => ({ copyToChannel: vi.fn() })),
  };
  const create = vi.fn(() => context as unknown as AudioContext);
  return { context, create, gains, sources };
}

const pitches = (text: string) => text.split(' ').map(parsePitch);

describe('createWebAudioEngine', () => {
  it('opens the sound only when something plays, and once', () => {
    const { context, create } = fakeContext();
    const engine = createWebAudioEngine(create);
    engine.stop();
    engine.setVolume(0.5);
    expect(create).not.toHaveBeenCalled();

    engine.playTogether(pitches('A2'));
    engine.playTogether(pitches('A2'));
    expect(create).toHaveBeenCalledTimes(1);
    expect(context.resume).toHaveBeenCalled();
  });

  it('does not resume a sound that is already running', () => {
    const { context, create } = fakeContext();
    context.state = 'running';
    createWebAudioEngine(create).playTogether(pitches('A2'));
    expect(context.resume).not.toHaveBeenCalled();
  });

  it('plays a chord with all the notes at the same time, each one softer', () => {
    const { create, sources, gains } = fakeContext();
    createWebAudioEngine(create).playTogether(pitches('C3 E3 G3 C4'));
    expect(sources.map(({ start }) => start.mock.calls)).toEqual(Array(4).fill([[10]]));
    expect(gains.slice(1).map(({ gain }) => gain.value)).toEqual(Array(4).fill(0.2));
  });

  it('plays a sequence on the clock of the audio, one note after the other', () => {
    const { create, sources } = fakeContext();
    void createWebAudioEngine(create).playSequence(pitches('C3 D3 E3'), 0.5);
    expect(sources.map(({ start }) => start.mock.calls[0]?.[0])).toEqual([10, 10.5, 11]);
    // Each note ends just after the next one starts.
    expect(sources[0]?.stop.mock.calls[0]?.[0]).toBeCloseTo(10.56);
    expect(sources[1]?.stop.mock.calls[0]?.[0]).toBeCloseTo(11.06);
  });

  it('makes the sound of each pitch only once', () => {
    const { context, create } = fakeContext();
    const engine = createWebAudioEngine(create);
    void engine.playSequence(pitches('C3 D3 C3'), 0.5);
    engine.playTogether(pitches('D3'));
    expect(context.createBuffer).toHaveBeenCalledTimes(2);
  });

  it('tells when the sequence ends', async () => {
    const { create, sources } = fakeContext();
    const done = createWebAudioEngine(create).playSequence(pitches('C3 D3'), 0.5);
    sources[1]?.onended?.();
    await expect(done).resolves.toBeUndefined();
  });

  it('ends at once when there is nothing to play', async () => {
    const { create } = fakeContext();
    await createWebAudioEngine(create).playSequence([], 0.5);
    expect(create).not.toHaveBeenCalled();
  });

  it.each([
    ['stop', (engine: ReturnType<typeof createWebAudioEngine>) => engine.stop()],
    [
      'another note',
      (engine: ReturnType<typeof createWebAudioEngine>) => engine.playTogether(pitches('A2')),
    ],
  ])('%s interrupts the sequence, with the notes still to come', async (_, interrupt) => {
    const { context, create, sources } = fakeContext();
    const engine = createWebAudioEngine(create);
    const done = engine.playSequence(pitches('C3 D3 E3'), 0.5);
    context.currentTime = 10.2;
    interrupt(engine);
    await expect(done).resolves.toBeUndefined();
    for (const { stop } of sources.slice(0, 3)) {
      expect(stop.mock.lastCall?.[0]).toBeCloseTo(10.26);
    }
  });

  it('starts at the default volume, and keeps one chosen before the first sound', () => {
    const first = fakeContext();
    createWebAudioEngine(first.create).playTogether(pitches('A2'));
    expect(first.gains[0]?.gain.value).toBeCloseTo(DEFAULT_VOLUME ** 2);

    const second = fakeContext();
    const engine = createWebAudioEngine(second.create);
    engine.setVolume(0);
    engine.playTogether(pitches('A2'));
    expect(second.gains[0]?.gain.value).toBe(0);
  });

  it('changes the volume while it plays', () => {
    const { create, gains } = fakeContext();
    const engine = createWebAudioEngine(create);
    engine.playTogether(pitches('A2'));
    engine.setVolume(0.5);
    expect(gains[0]?.gain.setTargetAtTime).toHaveBeenCalledWith(0.25, 10, 0.01);
  });
});
