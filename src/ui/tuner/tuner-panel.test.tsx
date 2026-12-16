import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadInstruments } from '../../lessons/instruments.ts';
import { MicrophoneError } from '../../platform/index.ts';
import { createInMemoryMicrophone } from '../../platform/memory/index.ts';
import type { AudioEngine } from '../../audio/index.ts';
import { TunerPanel } from './tuner-panel.tsx';

/** Only what the reference notes use (US-406). */
function fakeAudio() {
  return { holdNote: vi.fn<AudioEngine['holdNote']>(), stop: vi.fn<AudioEngine['stop']>() };
}
const audio = fakeAudio() as unknown as AudioEngine;

const guitar = loadInstruments()[0]!;
const RATE = 48_000;
/** A string sounding at `frequency`, with a louder 2nd harmonic. */
const string = (frequency: number) => (i: number) =>
  0.6 * Math.sin((2 * Math.PI * frequency * i) / RATE) +
  Math.sin((2 * Math.PI * 2 * frequency * i) / RATE + 1);

async function turnOn() {
  fireEvent.click(screen.getByRole('button', { name: 'Ligar' }));
  await act(() => Promise.resolve());
  await act(() => vi.advanceTimersByTimeAsync(100));
}

describe('TunerPanel (US-405)', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('opens the microphone only when turned on, shows the string heard and closes it', async () => {
    const inner = createInMemoryMicrophone(string(108), { sampleRate: RATE });
    // Which event was being handled when the app asked for the microphone.
    const askedDuring: (string | undefined)[] = [];
    const microphone = {
      state: inner.state,
      open: () => {
        askedDuring.push(window.event?.type);
        return inner.open();
      },
    };
    const { unmount } = render(
      <TunerPanel microphone={microphone} audio={audio} instrument={guitar} notation="letters" />,
    );
    expect(screen.getByText(/Nada é gravado nem enviado/)).toBeInTheDocument();
    expect(microphone.state.opened).toBe(0);
    fireEvent.click(screen.getByRole('button', { name: 'Ligar' }));
    // Inside the tap itself, not in a later effect: Safari only starts sound in a gesture (#119).
    expect(askedDuring).toEqual(['click']);
    await act(() => Promise.resolve());
    await act(() => vi.advanceTimersByTimeAsync(100));
    expect(microphone.state.open).toBe(true);
    expect(screen.getByText('A', { selector: 'p' })).toBeInTheDocument();
    expect(screen.getByText('Corda 5 (A)')).toBeInTheDocument();
    expect(screen.getByText('Baixa: aperte a corda')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /^-3\d cents$/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Desligar' }));
    expect(microphone.state.open).toBe(false);
    expect(screen.queryByText('Corda 5 (A)')).not.toBeInTheDocument();
    await turnOn();
    expect(microphone.state.opened).toBe(2);
    unmount();
    expect(microphone.state.open).toBe(false);
  });

  it('says in tune within 5 cents, in solfège too, and asks for a string in silence', async () => {
    const microphone = createInMemoryMicrophone(string(329.8), { sampleRate: RATE });
    render(
      <TunerPanel microphone={microphone} audio={audio} instrument={guitar} notation="solfege" />,
    );
    await turnOn();
    expect(screen.getByText('Corda 1 (Mi)')).toBeInTheDocument();
    expect(screen.getByText('Afinada')).toBeInTheDocument();
    const quiet = createInMemoryMicrophone(() => 0, { sampleRate: RATE });
    render(<TunerPanel microphone={quiet} audio={audio} instrument={guitar} notation="letters" />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Ligar' })[0]!);
    await act(() => Promise.resolve());
    await act(() => vi.advanceTimersByTimeAsync(100));
    expect(screen.getByText('Toque uma corda solta.')).toBeInTheDocument();
  });

  it('explains when the microphone is refused or missing, and stays off', async () => {
    const refused = createInMemoryMicrophone(() => 0, { error: new MicrophoneError('denied') });
    const { unmount } = render(
      <TunerPanel microphone={refused} audio={audio} instrument={guitar} notation="letters" />,
    );
    await turnOn();
    expect(screen.getByRole('alert')).toHaveTextContent('O microfone foi recusado');
    expect(screen.getByRole('button', { name: 'Ligar' })).toHaveAttribute('aria-pressed', 'false');
    unmount();
    const missing = createInMemoryMicrophone(() => 0, { error: new Error('no') });
    render(
      <TunerPanel microphone={missing} audio={audio} instrument={guitar} notation="letters" />,
    );
    await turnOn();
    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível abrir um microfone');
  });

  it('plays the reference note of each string until tapped again, and stops it on leaving (US-406)', () => {
    const sound = fakeAudio();
    const microphone = createInMemoryMicrophone(() => 0);
    const { unmount } = render(
      <TunerPanel
        microphone={microphone}
        audio={sound as unknown as AudioEngine}
        instrument={guitar}
        notation="solfege"
      />,
    );
    expect(screen.getByText('Toque em Ligar e depois uma corda solta.')).toBeInTheDocument();
    const buttons = screen.getAllByRole('button', { name: /^Ouvir a corda/ });
    expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual([
      'Ouvir a corda 6 (Mi)',
      'Ouvir a corda 5 (Lá)',
      'Ouvir a corda 4 (Ré)',
      'Ouvir a corda 3 (Sol)',
      'Ouvir a corda 2 (Si)',
      'Ouvir a corda 1 (Mi)',
    ]);
    fireEvent.click(buttons[1]!);
    expect(sound.holdNote).toHaveBeenCalledWith(guitar.strings.find((s) => s.index === 5)!.open);
    expect(buttons[1]).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(buttons[0]!);
    expect(buttons[1]).toHaveAttribute('aria-pressed', 'false');
    expect(buttons[0]).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(buttons[0]!);
    expect(sound.stop).toHaveBeenCalledTimes(1);
    expect(buttons[0]).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(buttons[2]!);
    unmount();
    expect(sound.stop).toHaveBeenCalledTimes(2);
    expect(microphone.state.opened).toBe(0);
  });
});
