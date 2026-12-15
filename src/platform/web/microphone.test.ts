import { describe, expect, it, vi } from 'vitest';
import { MicrophoneError } from '../errors.ts';
import { createWebMicrophone } from './microphone.ts';

function fakeContext() {
  const analyser = {
    fftSize: 0,
    getFloatTimeDomainData: vi.fn((frame: Float32Array) => frame.fill(0.5)),
  };
  const lowPass = { type: '', frequency: { value: 0 }, connect: vi.fn(() => analyser) };
  const connect = vi.fn(() => lowPass);
  const context = {
    createBiquadFilter: () => lowPass,
    sampleRate: 44_100,
    state: 'suspended',
    resume: vi.fn(() => Promise.resolve()),
    createAnalyser: () => analyser,
    createMediaStreamSource: vi.fn(() => ({ connect })),
    close: vi.fn(() => Promise.resolve()),
  };
  return { context: context as unknown as AudioContext, raw: context, analyser, connect, lowPass };
}

describe('createWebMicrophone (US-405)', () => {
  it('starts the sound in the tap, opens the microphone without voice processing, reads and turns it off', async () => {
    const stop = vi.fn();
    const stream = { getTracks: () => [{ stop }] } as unknown as MediaStream;
    const getUserMedia = vi.fn(() => Promise.resolve(stream));
    const { context, raw, analyser, connect, lowPass } = fakeContext();
    const opening = createWebMicrophone({ getUserMedia }, () => context).open();
    // In the same call as the tap, before waiting for the permission (#119).
    expect(raw.resume).toHaveBeenCalled();
    const input = await opening;
    expect(getUserMedia).toHaveBeenCalledWith({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    expect(raw.createMediaStreamSource).toHaveBeenCalledWith(stream);
    // Through a low-pass at 1.5 kHz, which helps hear a quiet string (#122).
    expect(connect).toHaveBeenCalledWith(lowPass);
    expect([lowPass.type, lowPass.frequency.value]).toEqual(['lowpass', 1500]);
    expect(lowPass.connect).toHaveBeenCalledWith(analyser);
    expect(analyser.fftSize).toBe(4096);
    expect(input.sampleRate).toBe(44_100);
    const frame = new Float32Array(4);
    input.read(frame);
    expect([...frame]).toEqual([0.5, 0.5, 0.5, 0.5]);
    input.close();
    input.close();
    expect(stop).toHaveBeenCalledTimes(1);
    expect(raw.close).toHaveBeenCalledTimes(1);
    input.read(new Float32Array(4));
    expect(analyser.getFloatTimeDomainData).toHaveBeenCalledTimes(1);
  });

  it('says denied when refused, and unavailable when there is no microphone', async () => {
    const { context, raw } = fakeContext();
    const refused = () => Promise.reject(new DOMException('no', 'NotAllowedError'));
    await expect(
      createWebMicrophone({ getUserMedia: refused }, () => context).open(),
    ).rejects.toMatchObject({ reason: 'denied' });
    expect(raw.close).toHaveBeenCalled();
    const missing = () => Promise.reject(new DOMException('no', 'NotFoundError'));
    await expect(
      createWebMicrophone({ getUserMedia: missing }, () => context).open(),
    ).rejects.toMatchObject({ reason: 'unavailable' });
    await expect(createWebMicrophone(undefined, () => context).open()).rejects.toBeInstanceOf(
      MicrophoneError,
    );
  });
});
