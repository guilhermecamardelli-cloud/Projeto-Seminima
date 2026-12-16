import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AudioEngine } from '../../audio/index.ts';
import { pitchAt } from '../../core/instrument/index.ts';
import { pitchToFrequency } from '../../core/pitch/index.ts';
import { loadInstruments } from '../../lessons/instruments.ts';
import { MicrophoneError } from '../../platform/index.ts';
import { createInMemoryMicrophone } from '../../platform/memory/index.ts';
import { FindNotePlayer } from './find-note-player.tsx';

const guitar = loadInstruments()[0]!;
const RATE = 48_000;

function renderPlayer(sound: (sample: number) => number, error?: Error) {
  const microphone = createInMemoryMicrophone(sound, { sampleRate: RATE, ...(error && { error }) });
  const onAnswer = vi.fn<(correct: boolean) => void>();
  const audio = { playTogether: vi.fn() } as unknown as AudioEngine;
  render(
    <FindNotePlayer
      title="Achar"
      // String 5 only, so that the note asked is easy to know: the 3rd fret is C.
      params={{ strings: [5], notes: 'natural', maxFret: 12 }}
      instrument={guitar}
      notation="letters"
      audio={audio}
      random={() => 0}
      onAnswer={onAnswer}
      onBack={() => {}}
      backText="Voltar"
      microphone={microphone}
    />,
  );
  return { microphone, onAnswer, audio };
}

/** A string at the frequency of the note asked, read from the prompt, on string 5. */
function askedFrequency(): number {
  const [, letter] = /^Toque ([A-G])/.exec(screen.getByText(/^Toque /).textContent)!;
  for (let fret = 0; fret <= 12; fret += 1) {
    const pitch = pitchAt(guitar, { string: 5, fret });
    if (pitch.note.letter === letter && pitch.note.accidental === 0) return pitchToFrequency(pitch);
  }
  throw new Error('not found');
}

describe('FindNotePlayer by playing (US-403)', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('answers with the note played on the instrument, once it is steady', async () => {
    let frequency = 0;
    const { microphone, onAnswer } = renderPlayer((i) =>
      frequency === 0 ? 0 : Math.sin((2 * Math.PI * frequency * i) / RATE),
    );
    expect(screen.getByText(/responder tocando a nota/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Responder tocando' }));
    await act(() => Promise.resolve());
    expect(microphone.state.open).toBe(true);
    expect(screen.getByText(/^Ouvindo:/)).toBeInTheDocument();
    frequency = askedFrequency();
    await act(() => vi.advanceTimersByTimeAsync(400));
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith(true);
    expect(screen.getByText(/^Certo/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Parar de ouvir' }));
    expect(microphone.state.open).toBe(false);
  });

  it('says so when the microphone is refused, and the neck still answers', async () => {
    renderPlayer(() => 0, new MicrophoneError('denied'));
    fireEvent.click(screen.getByRole('button', { name: 'Responder tocando' }));
    await act(() => Promise.resolve());
    expect(screen.getByRole('alert')).toHaveTextContent('O microfone foi recusado.');
    expect(screen.getByRole('button', { name: 'Responder tocando' })).toBeInTheDocument();
  });
});
