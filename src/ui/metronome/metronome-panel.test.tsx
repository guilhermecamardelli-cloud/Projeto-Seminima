import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { AudioEngine } from '../../audio/index.ts';
import { MetronomePanel } from './metronome-panel.tsx';

function renderPanel() {
  const audio = {
    playTogether: vi.fn(),
    playSequence: vi.fn(() => Promise.resolve()),
    stop: vi.fn(),
    startMetronome: vi.fn<AudioEngine['startMetronome']>(),
    stopMetronome: vi.fn(),
    playSteps: vi.fn<AudioEngine['playSteps']>(() => Promise.resolve(true)),
    playMeasures: vi.fn<AudioEngine['playMeasures']>(() => Promise.resolve(true)),
    setVolume: vi.fn(),
  };
  const view = render(<MetronomePanel audio={audio} />);
  return { audio, ...view };
}

const slider = () => screen.getByRole('slider', { name: 'Andamento' });

describe('MetronomePanel', () => {
  it('starts at 80 BPM in 4/4 with one click per beat, and stops', () => {
    const { audio } = renderPanel();
    expect(audio.startMetronome).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Iniciar' }));
    expect(audio.startMetronome.mock.lastCall?.[0]).toEqual({
      bpm: 80,
      timeSignature: '4/4',
      subdivision: 1,
    });

    fireEvent.click(screen.getByRole('button', { name: 'Parar' }));
    expect(audio.stopMetronome).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Iniciar' })).toBeInTheDocument();
  });

  it('offers 30 to 240 BPM', () => {
    renderPanel();
    expect(slider()).toHaveAttribute('min', '30');
    expect(slider()).toHaveAttribute('max', '240');

    fireEvent.change(slider(), { target: { value: '30' } });
    expect(screen.getByRole('button', { name: 'Mais lento' })).toBeDisabled();
    fireEvent.change(slider(), { target: { value: '240' } });
    expect(screen.getByRole('button', { name: 'Mais rápido' })).toBeDisabled();
    expect(screen.getByText('240')).toBeInTheDocument();
  });

  it('changes the metronome while it plays', () => {
    const { audio } = renderPanel();
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar' }));

    fireEvent.click(screen.getByRole('button', { name: 'Mais rápido' }));
    expect(audio.startMetronome.mock.lastCall?.[0]).toMatchObject({ bpm: 81 });
    fireEvent.click(screen.getByRole('radio', { name: '3/4' }));
    fireEvent.click(screen.getByRole('radio', { name: '2' }));
    expect(audio.startMetronome.mock.lastCall?.[0]).toEqual({
      bpm: 81,
      timeSignature: '3/4',
      subdivision: 2,
    });
  });

  it('keeps the choices for the next start without playing', () => {
    const { audio } = renderPanel();
    fireEvent.click(screen.getByRole('button', { name: 'Mais lento' }));
    fireEvent.click(screen.getByRole('radio', { name: '2/4' }));
    expect(audio.startMetronome).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar' }));
    expect(audio.startMetronome.mock.lastCall?.[0]).toMatchObject({
      bpm: 79,
      timeSignature: '2/4',
    });
  });

  it('shows that it stopped when an exercise takes its place', () => {
    const { audio } = renderPanel();
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar' }));
    act(() => audio.startMetronome.mock.lastCall?.[1]?.());
    expect(screen.getByRole('button', { name: 'Iniciar' })).toBeInTheDocument();
    // It did not stop the exercise.
    expect(audio.stopMetronome).not.toHaveBeenCalled();
  });

  it('stops the metronome when it leaves the screen', () => {
    const { audio, unmount } = renderPanel();
    unmount();
    expect(audio.stopMetronome).toHaveBeenCalled();
  });
});
