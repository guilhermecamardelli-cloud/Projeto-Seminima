import { afterEach, describe, expect, it, vi } from 'vitest';
import { parsePitch } from '../../core/pitch/index.ts';
import { DEFAULT_VOLUME, type MetronomeSettings } from '../audio-engine.ts';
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
    detune: {
      value: 0,
      setValueAtTime: vi.fn<(value: number, time: number) => void>(),
      linearRampToValueAtTime: vi.fn<(value: number, time: number) => void>(),
    },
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
    createOscillator: vi.fn(() => ({ ...fakeSource(), type: '', frequency: { value: 0 } })),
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

describe('the metronome', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  const at = (bpm: number, more: Partial<MetronomeSettings> = {}): MetronomeSettings => ({
    bpm,
    timeSignature: '4/4',
    subdivision: 1,
    ...more,
  });

  /** A clock that moves with the timers, as the audio clock does while it plays. */
  function running() {
    vi.useFakeTimers();
    const fake = fakeContext();
    fake.context.state = 'running';
    const engine = createWebAudioEngine(fake.create);
    const advance = (seconds: number) => {
      for (let step = 0; step < Math.round(seconds / 0.025); step++) {
        fake.context.currentTime += 0.025;
        vi.advanceTimersByTime(25);
      }
    };
    /** When each click starts, and how loud, from the start. */
    const clicks = () =>
      fake.sources.map((source, index) => ({
        time: Math.round((source.start.mock.calls[0]![0] - 10) * 1000) / 1000,
        gain: fake.gains[index + 1]!.gain.value,
      }));
    return { ...fake, engine, advance, clicks };
  }

  it('clicks on the clock of the audio, at the tempo, with the accent on beat 1', () => {
    const { engine, advance, clicks } = running();
    engine.startMetronome(at(120));
    advance(2.1);
    const times = clicks().map(({ time }) => time);
    expect(times).toEqual([0.03, 0.53, 1.03, 1.53, 2.03]);
    const gains = clicks().map(({ gain }) => gain);
    expect(gains).toEqual([0.5, 0.3, 0.3, 0.3, 0.5]);
  });

  it('starts at once, without an audible delay', () => {
    const { engine, clicks } = running();
    engine.startMetronome(at(60));
    expect(clicks()[0]?.time).toBeLessThanOrEqual(0.05);
  });

  it('keeps time when the timers are late', () => {
    const { engine, context, clicks } = running();
    engine.startMetronome(at(240));
    // The clock moves, the timer wakes up 60 ms late each time.
    for (let step = 0; step < 10; step++) {
      context.currentTime += 0.085;
      vi.advanceTimersByTime(85);
    }
    const times = clicks().map(({ time }) => time);
    times.slice(1).forEach((time, index) => expect(time - times[index]!).toBeCloseTo(0.25, 6));
  });

  it('clicks between the beats with a subdivision, softer', () => {
    const { engine, advance, clicks } = running();
    engine.startMetronome(at(60, { timeSignature: '2/4', subdivision: 4 }));
    advance(1.9);
    expect(clicks().map(({ time }) => time)).toEqual([
      0.03, 0.28, 0.53, 0.78, 1.03, 1.28, 1.53, 1.78,
    ]);
    expect(clicks().map(({ gain }) => gain)).toEqual([
      0.5, 0.15, 0.15, 0.15, 0.3, 0.15, 0.15, 0.15,
    ]);
  });

  it('changes the tempo from the next click and keeps the count', () => {
    const { engine, advance, clicks } = running();
    engine.startMetronome(at(60, { timeSignature: '3/4' }));
    advance(0.95);
    engine.startMetronome(at(120, { timeSignature: '3/4' }));
    advance(1);
    expect(clicks().map(({ time }) => time)).toEqual([0.03, 1.03, 1.53, 2.03]);
    expect(clicks().map(({ gain }) => gain)).toEqual([0.5, 0.3, 0.3, 0.5]);
  });

  it('starts a new measure when the time signature changes', () => {
    const { engine, advance, clicks } = running();
    engine.startMetronome(at(60));
    advance(0.95);
    engine.startMetronome(at(60, { timeSignature: '2/4' }));
    advance(2);
    expect(clicks().map(({ time }) => time)).toEqual([0.03, 1.03, 2.03, 3.03]);
    expect(clicks().map(({ gain }) => gain)).toEqual([0.5, 0.3, 0.5, 0.3]);
  });

  it('stops at once, with the clicks already booked', () => {
    const { engine, advance, sources, clicks } = running();
    engine.startMetronome(at(120));
    advance(0.45);
    engine.stopMetronome();
    expect(sources.at(-1)?.stop).toHaveBeenCalled();
    advance(2);
    expect(clicks()).toHaveLength(2);
    engine.stopMetronome();
  });

  it('goes on while notes play and stop', () => {
    const { engine, advance, clicks } = running();
    engine.startMetronome(at(120));
    engine.playTogether(pitches('A2'));
    engine.stop();
    advance(1);
    // One source was the note.
    expect(clicks().length).toBeGreaterThanOrEqual(3);
  });

  it('carries on from now after a pause, without a burst of clicks', () => {
    const { engine, context, clicks } = running();
    engine.startMetronome(at(120));
    context.currentTime += 5; // the timers slept, the audio did not
    vi.advanceTimersByTime(25);
    const times = clicks().map(({ time }) => time);
    expect(times).toEqual([0.03, 5.03]);
  });

  describe('where it is, in beats (US-308)', () => {
    it('is nowhere when no metronome plays', () => {
      const { engine, advance } = running();
      expect(engine.metronomeBeat()).toBeUndefined();
      engine.startMetronome(at(120));
      advance(1);
      engine.stopMetronome();
      expect(engine.metronomeBeat()).toBeUndefined();
    });

    it('follows the clock of the sound, from the first click', () => {
      const { engine, advance, context } = running();
      engine.startMetronome(at(120));
      // The first click is 30 ms away: a little before beat 0.
      expect(engine.metronomeBeat()).toBeCloseTo(-0.06, 6);
      for (const seconds of [0.1, 0.4, 0.5, 1.2]) {
        advance(seconds);
        const expected = (context.currentTime - 10.03) * 2;
        expect(engine.metronomeBeat()).toBeCloseTo(expected, 6);
      }
    });

    it('does not drift after minutes of clicks', () => {
      const { engine, advance, context } = running();
      engine.startMetronome(at(97));
      advance(180);
      const expected = ((context.currentTime - 10.03) * 97) / 60;
      expect(engine.metronomeBeat()).toBeCloseTo(expected, 6);
    });

    it('counts beats, not the clicks between them', () => {
      const { engine, advance } = running();
      engine.startMetronome(at(60, { subdivision: 4 }));
      advance(2.53);
      expect(engine.metronomeBeat()).toBeCloseTo(2.5, 1);
    });

    it('goes on counting when the tempo changes, at the new tempo', () => {
      const { engine, advance } = running();
      engine.startMetronome(at(60));
      advance(1.5);
      const before = engine.metronomeBeat()!;
      engine.startMetronome(at(120));
      advance(0.1);
      // The next click comes sooner: the count moves on, by less than a beat.
      const after = engine.metronomeBeat()!;
      expect(after).toBeGreaterThan(before);
      expect(after - before).toBeLessThan(1);
      advance(1);
      expect(engine.metronomeBeat()! - after).toBeCloseTo(2, 6);
    });
  });

  describe('for some measures', () => {
    it('stops by itself, and tells when the last measure is over', async () => {
      const { engine, advance, clicks, context } = running();
      const beats: string[] = [];
      let end: { finished: boolean; at: number } | undefined;
      const done = engine
        .playMeasures(at(120, { timeSignature: '2/4' }), 2, (measure, beat) =>
          beats.push(`${measure}.${beat}`),
        )
        .then((finished) => (end = { finished, at: context.currentTime - 10 }));
      advance(1.9);
      await Promise.resolve();
      expect(end).toBeUndefined(); // the last beat is still sounding
      advance(0.15);
      await done;
      expect(end?.finished).toBe(true);
      expect(end?.at).toBeGreaterThanOrEqual(2.03);
      advance(2);
      expect(clicks().map(({ time }) => time)).toEqual([0.03, 0.53, 1.03, 1.53]);
      expect(clicks().map(({ gain }) => gain)).toEqual([0.5, 0.3, 0.5, 0.3]);
      expect(beats).toEqual(['1.1', '1.2', '2.1', '2.2']);
    });

    it('tells of a beat when it sounds, not when it is booked', () => {
      const { engine, advance } = running();
      const onBeat = vi.fn();
      void engine.playMeasures(at(60, { subdivision: 2 }), 1, onBeat);
      expect(onBeat).not.toHaveBeenCalled();
      advance(0.95); // the click at 1.03 is booked already
      expect(onBeat.mock.calls).toEqual([[1, 1]]);
      advance(0.1);
      expect(onBeat.mock.calls).toEqual([
        [1, 1],
        [1, 2],
      ]);
    });

    it('goes on while the user hears a note, and ends with stop', async () => {
      const { engine, advance, sources } = running();
      const done = engine.playMeasures(at(120), 1);
      advance(0.2);
      engine.playTogether(pitches('A2'));
      advance(0.5);
      const before = sources.length;
      expect(before).toBe(3); // two clicks and the note
      engine.stop();
      await expect(done).resolves.toBe(false);
      advance(2);
      expect(sources).toHaveLength(before);
    });

    it('takes the place of the metronome, and tells it', () => {
      const { engine, advance, clicks } = running();
      const onReplaced = vi.fn();
      engine.startMetronome(at(60), onReplaced);
      advance(0.5);
      void engine.playMeasures(at(120, { timeSignature: '2/4' }), 1);
      expect(onReplaced).toHaveBeenCalledTimes(1);
      advance(3);
      expect(clicks().map(({ time }) => time)).toEqual([0.03, 0.53, 1.03]);
    });

    it('gives its place to the metronome', async () => {
      const { engine, advance, clicks } = running();
      const done = engine.playMeasures(at(120), 1);
      advance(0.2);
      engine.startMetronome(at(60));
      await expect(done).resolves.toBe(false);
      advance(6);
      expect(clicks().length).toBeGreaterThan(6);
    });

    it('rejects a tempo that is not one', () => {
      const { engine } = running();
      expect(() => void engine.playMeasures(at(0), 1)).toThrow();
    });
  });

  it('rejects a tempo that is not one', () => {
    const { engine } = running();
    expect(() => engine.startMetronome(at(0))).toThrow();
  });
});

describe('the steps of a sequence', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  /** A clock that moves with the timers, as the audio clock does while it plays. */
  function running() {
    vi.useFakeTimers();
    const fake = fakeContext();
    fake.context.state = 'running';
    const engine = createWebAudioEngine(fake.create);
    const advance = (seconds: number) => {
      for (let step = 0; step < Math.round(seconds / 0.025); step++) {
        fake.context.currentTime += 0.025;
        vi.advanceTimersByTime(25);
      }
    };
    const round = (time: number) => Math.round((time - 10) * 1000) / 1000;
    /** What started, when and how loud. Notes are at 0.4 over the root of their count. */
    const sounds = () =>
      fake.sources.map((source, index) => ({
        time: round(source.start.mock.calls[0]![0]),
        gain: Math.round(fake.gains[index + 1]!.gain.value * 1000) / 1000,
      }));
    const notes = () => sounds().filter(({ gain }) => gain === 0.4 || gain === 0.283);
    const clicks = () => sounds().filter(({ gain }) => gain === 0.5 || gain === 0.3);
    return { ...fake, engine, advance, round, notes, clicks };
  }

  /** A D5 for half a second, a rest for a second, then one note for a quarter of a second. */
  const riff = [
    { pitches: pitches('D3 A3'), seconds: 0.5 },
    { pitches: [], seconds: 1 },
    { pitches: pitches('G4'), seconds: 0.25 },
  ];

  const at120: MetronomeSettings = { bpm: 120, timeSignature: '4/4', subdivision: 1 };

  it('plays each step on the clock of the audio, the notes of a step together', () => {
    const { engine, advance, notes } = running();
    void engine.playSteps(riff);
    advance(2);
    expect(notes()).toEqual([
      { time: 0.03, gain: 0.283 },
      { time: 0.03, gain: 0.283 },
      { time: 1.53, gain: 0.4 },
    ]);
  });

  it('bends a note up without plucking it again (US-802)', () => {
    const { engine, advance, sources, round } = running();
    void engine.playSteps([{ pitches: pitches('G3'), seconds: 1, bend: 2 }]);
    advance(2);
    expect(sources).toHaveLength(1);
    const { detune } = sources[0]!;
    expect(detune.setValueAtTime.mock.calls.map(([value, time]) => [value, round(time)])).toEqual([
      [0, 0.03],
    ]);
    expect(
      detune.linearRampToValueAtTime.mock.calls.map(([value, time]) => [value, round(time)]),
    ).toEqual([[200, 0.23]]);
  });

  it('slides from one note to the next as one sound (US-802)', () => {
    const { engine, advance, sources, gains, round } = running();
    void engine.playSteps([
      { pitches: pitches('C4'), seconds: 0.5 },
      { pitches: pitches('D4'), seconds: 0.5, slide: true },
      { pitches: pitches('E4'), seconds: 0.5, slide: true },
      { pitches: pitches('C4'), seconds: 0.5 },
    ]);
    advance(3);
    // C4 is plucked once and glides to D4 and E4; the last C4 is a new note.
    expect(sources).toHaveLength(2);
    const { detune } = sources[0]!;
    expect(
      detune.linearRampToValueAtTime.mock.calls.map(([value, time]) => [value, round(time)]),
    ).toEqual([
      [200, 0.61],
      [400, 1.11],
    ]);
    // It is let go only at the end of the last slide.
    expect(round(gains[1]!.gain.setTargetAtTime.mock.calls[0]![1] as number)).toBe(1.53);
  });

  it('holds each note to the end of its step; the last one rings a little longer', () => {
    const { engine, advance, gains, round } = running();
    void engine.playSteps(riff);
    advance(2);
    const releases = gains
      .slice(1)
      .map(({ gain }) => round(gain.setTargetAtTime.mock.calls[0]![1] as number));
    expect(releases).toEqual([0.53, 0.53, 1.78 + 0.8]);
  });

  it('tells of each step when it starts, and ends after the last one', async () => {
    const { engine, advance, context } = running();
    const steps: string[] = [];
    let end: { finished: boolean; at: number } | undefined;
    const done = engine
      .playSteps(riff, {
        onStep: (index) => steps.push(`${index}@${Math.round((context.currentTime - 10) * 100)}`),
      })
      .then((finished) => (end = { finished, at: context.currentTime - 10 }));
    advance(1.7);
    await Promise.resolve();
    expect(end).toBeUndefined();
    // Each one on the first wake-up after it starts.
    expect(steps).toEqual(['0@5', '1@55', '2@155']);
    advance(0.15);
    await done;
    expect(end?.finished).toBe(true);
    expect(end?.at).toBeGreaterThanOrEqual(1.78);
  });

  it('starts again after the last step with loop, until stopped', async () => {
    const { engine, advance, notes } = running();
    const steps: number[] = [];
    const done = engine.playSteps(riff, { loop: true, onStep: (index) => steps.push(index) });
    advance(3.4);
    expect(steps).toEqual([0, 1, 2, 0, 1, 2]);
    expect(notes().map(({ time }) => time)).toEqual([0.03, 0.03, 1.53, 1.78, 1.78, 3.28]);
    engine.stop();
    await expect(done).resolves.toBe(false);
    advance(2);
    expect(steps).toHaveLength(6);
  });

  it('does not keep the notes of every round of a loop', () => {
    const { engine, advance, sources } = running();
    void engine.playSteps(riff, { loop: true });
    advance(4);
    for (const source of sources) source.onended?.();
    engine.stop();
    // Only the notes still playing are released: none.
    const releasedTwice = sources.filter(({ stop }) => stop.mock.calls.length > 1);
    expect(releasedTwice).toEqual([]);
  });

  it('ends at once when there is nothing to play', async () => {
    const { engine, create } = running();
    await expect(engine.playSteps([])).resolves.toBe(true);
    expect(create).not.toHaveBeenCalled();
  });

  it('gives its place to other notes', async () => {
    const { engine } = running();
    const done = engine.playSteps(riff);
    engine.playTogether(pitches('E2'));
    await expect(done).resolves.toBe(false);
  });

  it('clicks along from the first step, on the same clock, and stops with the steps', async () => {
    const { engine, advance, clicks } = running();
    const done = engine.playSteps(riff, { loop: true, metronome: at120 });
    advance(2.1);
    expect(clicks().map(({ time }) => time)).toEqual([0.03, 0.53, 1.03, 1.53, 2.03]);
    engine.stop();
    await done;
    advance(2);
    expect(clicks()).toHaveLength(5);
  });

  it('stops its clicks when the steps end', async () => {
    const { engine, advance, clicks } = running();
    const done = engine.playSteps(riff, { metronome: at120 });
    advance(1.85);
    await expect(done).resolves.toBe(true);
    const count = clicks().length;
    advance(2);
    expect(clicks()).toHaveLength(count);
  });

  it('takes the place of the metronome, and tells it', () => {
    const { engine, advance, clicks } = running();
    const onReplaced = vi.fn();
    engine.startMetronome({ ...at120, bpm: 60 }, onReplaced);
    advance(0.2);
    void engine.playSteps(riff, { metronome: at120 });
    expect(onReplaced).toHaveBeenCalledOnce();
    advance(1);
    expect(clicks().map(({ time }) => time)).toEqual([0.03, 0.23, 0.73, 1.23]);
  });

  it('leaves the clicks to the metronome started while it plays, and goes on', () => {
    const { engine, advance, notes, clicks } = running();
    void engine.playSteps(riff, { loop: true, metronome: at120 });
    advance(0.6);
    engine.startMetronome({ ...at120, bpm: 60 });
    advance(1.5);
    expect(notes().map(({ time }) => time)).toContain(1.53);
    // Its own clicks stop: one a second from now on.
    expect(clicks().filter(({ time }) => time > 0.6)).toHaveLength(2);
    engine.stop();
    advance(1.1);
    expect(clicks().filter(({ time }) => time > 0.6)).toHaveLength(3);
  });

  it('rejects a tempo that is not one for the clicks', () => {
    const { engine } = running();
    expect(() => void engine.playSteps(riff, { metronome: { ...at120, bpm: 0 } })).toThrow();
  });

  it('holds a steady tone at the pitch until stopped or replaced (US-406)', () => {
    const { context, create, gains } = fakeContext();
    const engine = createWebAudioEngine(create);
    engine.holdNote(parsePitch('A2'));
    const tone = context.createOscillator.mock.results[0]!.value as ReturnType<
      typeof fakeSource
    > & { type: string; frequency: { value: number } };
    expect([tone.type, tone.frequency.value]).toEqual(['triangle', 110]);
    expect(tone.start).toHaveBeenCalledWith(10);
    expect(tone.stop).not.toHaveBeenCalled();
    const held = gains.at(-1)!;
    expect(held.gain.setTargetAtTime).toHaveBeenCalledWith(0.25, 10, 0.01);
    engine.holdNote(parsePitch('E2'));
    expect(tone.stop).toHaveBeenCalled();
    engine.stop();
    const second = context.createOscillator.mock.results[1]!.value as ReturnType<typeof fakeSource>;
    expect(second.stop).toHaveBeenCalled();
  });
});
