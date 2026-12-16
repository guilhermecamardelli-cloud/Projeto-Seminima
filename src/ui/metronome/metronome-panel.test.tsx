import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AudioEngine } from '../../audio/index.ts';
import type { Theme } from '../theme/theme.ts';
import { MetronomePanel } from './metronome-panel.tsx';
import { swingDegrees, weightY } from './pendulum.tsx';

function renderPanel(theme: Theme = 'measure') {
  const audio = {
    playTogether: vi.fn(),
    playSequence: vi.fn(() => Promise.resolve()),
    stop: vi.fn(),
    startMetronome: vi.fn<AudioEngine['startMetronome']>(),
    stopMetronome: vi.fn(),
    metronomeBeat: vi.fn<AudioEngine['metronomeBeat']>(() => undefined),
    holdNote: vi.fn<AudioEngine['holdNote']>(),
    playSteps: vi.fn<AudioEngine['playSteps']>(() => Promise.resolve(true)),
    playMeasures: vi.fn<AudioEngine['playMeasures']>(() => Promise.resolve(true)),
    setVolume: vi.fn(),
  };
  const view = render(<MetronomePanel audio={audio} theme={theme} />);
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

  describe('the pendulum of Madeira (US-308)', () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    /** Runs each frame when the test says so. */
    function frames() {
      let next: FrameRequestCallback | undefined;
      vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
        next = callback;
        return 1;
      });
      const cancel = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
      return {
        run: () => act(() => next?.(0)),
        cancel,
      };
    }

    const pendulum = () => screen.queryByTestId('pendulum');
    const angle = () => pendulum()!.style.getPropertyValue('--angle');

    it('is only in the Madeira look, which also names the tempo', () => {
      renderPanel('measure');
      expect(pendulum()).not.toBeInTheDocument();
      expect(screen.queryByText('Andante')).not.toBeInTheDocument();
      expect(slider()).toHaveAttribute('aria-valuetext', '80 BPM');
      cleanup();
      renderPanel('wood');
      expect(pendulum()).toBeInTheDocument();
      expect(slider()).toHaveAttribute('aria-valuetext', '80 BPM, Andante');
      fireEvent.change(slider(), { target: { value: '132' } });
      expect(screen.getByText('Allegro', { selector: 'p' })).toBeInTheDocument();
    });

    it('writes the names of tempo on its scale', () => {
      renderPanel('wood');
      const scale = [...pendulum()!.querySelectorAll('text')].map((text) => text.textContent);
      expect(scale).toEqual([
        'Largo',
        'Larghetto',
        'Adagio',
        'Andante',
        'Moderato',
        'Allegro',
        'Presto',
        'Prestissimo',
      ]);
    });

    it('moves the weight down as the tempo gets faster', () => {
      renderPanel('wood');
      const weight = () => screen.getByTestId('weight').getAttribute('transform');
      fireEvent.change(slider(), { target: { value: '30' } });
      expect(weight()).toBe(`translate(0 ${weightY(30)})`);
      fireEvent.change(slider(), { target: { value: '240' } });
      expect(weight()).toBe(`translate(0 ${weightY(240)})`);
      expect(weightY(240)).toBeGreaterThan(weightY(30));
    });

    it('swings with the beats of the sound, and stands still when stopped', () => {
      const { run, cancel } = frames();
      const { audio } = renderPanel('wood');
      expect(angle()).toBe('0deg');
      audio.metronomeBeat.mockReturnValue(0);
      fireEvent.click(screen.getByRole('button', { name: 'Iniciar' }));
      expect(angle()).toBe('12deg');
      expect(pendulum()).toHaveAttribute('data-lit');

      audio.metronomeBeat.mockReturnValue(0.5);
      run();
      expect(Number.parseFloat(angle())).toBeCloseTo(0, 6);
      expect(pendulum()).not.toHaveAttribute('data-lit');

      audio.metronomeBeat.mockReturnValue(1);
      run();
      expect(angle()).toBe('-12deg');

      fireEvent.click(screen.getByRole('button', { name: 'Parar' }));
      expect(cancel).toHaveBeenCalled();
      expect(angle()).toBe('0deg');
    });

    it('keeps the lamp off before the first click', () => {
      frames();
      const { audio } = renderPanel('wood');
      audio.metronomeBeat.mockReturnValue(-0.05);
      fireEvent.click(screen.getByRole('button', { name: 'Iniciar' }));
      expect(pendulum()).not.toHaveAttribute('data-lit');
    });

    it('is at one end at each click, and in the middle between two', () => {
      expect(swingDegrees(2)).toBe(12);
      expect(swingDegrees(3)).toBe(-12);
      expect(swingDegrees(2.5)).toBeCloseTo(0, 10);
    });
  });
});
