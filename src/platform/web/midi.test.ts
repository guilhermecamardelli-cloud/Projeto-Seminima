import { describe, expect, it, vi } from 'vitest';
import { MidiError } from '../errors.ts';
import { createWebMidi } from './midi.ts';

function fakeAccess() {
  const input = {
    id: 'in-1',
    name: 'Teclado',
    state: 'connected',
    onmidimessage: null as ((event: { data: Uint8Array }) => void) | null,
  };
  const access = {
    inputs: new Map([['in-1', input]]),
    onstatechange: null as (() => void) | null,
  };
  return { input, access };
}

describe('createWebMidi (US-1105)', () => {
  it('passes on the keys pressed, and not the keys let go', async () => {
    const { input, access } = fakeAccess();
    const onNote = vi.fn();
    const onDevices = vi.fn();
    const midi = createWebMidi(() => Promise.resolve(access as unknown as MIDIAccess));
    const connection = await midi.open(onNote, onDevices);
    expect(onDevices).toHaveBeenCalledWith(['Teclado']);
    input.onmidimessage?.({ data: new Uint8Array([0x90, 60, 100]) });
    input.onmidimessage?.({ data: new Uint8Array([0x90, 60, 0]) });
    input.onmidimessage?.({ data: new Uint8Array([0x80, 62, 64]) });
    input.onmidimessage?.({ data: new Uint8Array([0x91, 64, 30]) });
    expect(onNote.mock.calls).toEqual([[60], [64]]);
    connection.close();
    expect(input.onmidimessage).toBeNull();
    expect(access.onstatechange).toBeNull();
  });

  it('tells when a keyboard comes or goes', async () => {
    const { input, access } = fakeAccess();
    const onDevices = vi.fn();
    const midi = createWebMidi(() => Promise.resolve(access as unknown as MIDIAccess));
    await midi.open(vi.fn(), onDevices);
    input.state = 'disconnected';
    access.onstatechange?.();
    expect(onDevices).toHaveBeenLastCalledWith([]);
  });

  it('fails with a reason when there is no MIDI or it is refused', async () => {
    await expect(createWebMidi(undefined).open(vi.fn(), vi.fn())).rejects.toMatchObject({
      reason: 'unavailable',
    });
    const refused = createWebMidi(() => Promise.reject(new DOMException('no', 'SecurityError')));
    const error: unknown = await refused.open(vi.fn(), vi.fn()).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(MidiError);
    expect(error).toMatchObject({ reason: 'denied' });
  });
});
