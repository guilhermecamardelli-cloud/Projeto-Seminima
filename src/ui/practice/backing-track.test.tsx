import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { AudioEngine, StepOptions } from '../../audio/index.ts';
import { pitchToString } from '../../core/pitch/index.ts';
import type { TimedStep } from '../../core/sequence/index.ts';
import { loadProgressions } from '../../lessons/progressions.ts';
import { BackingTrack } from './backing-track.tsx';

function fakeAudio() {
  const played: { steps: readonly TimedStep[]; options: StepOptions | undefined }[] = [];
  let finish: ((finished: boolean) => void) | undefined;
  const stop = vi.fn(() => finish?.(false));
  const playSteps = vi.fn((steps: readonly TimedStep[], options?: StepOptions) => {
    played.push({ steps, options });
    return new Promise<boolean>((resolve) => (finish = resolve));
  });
  return { audio: { playSteps, stop } as unknown as AudioEngine, played, stop };
}

describe('BackingTrack (US-404)', () => {
  it('plays the progression in the key, again and again, marking the chord that sounds', async () => {
    const { audio, played, stop } = fakeAudio();
    render(<BackingTrack progressions={loadProgressions()} audio={audio} notation="letters" />);
    fireEvent.change(screen.getByRole('combobox', { name: 'Tom' }), { target: { value: 'G' } });
    const chords = within(screen.getByRole('list', { name: 'Acordes da progressão' }));
    expect(chords.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'G',
      'C',
      'D',
      'G',
    ]);

    fireEvent.click(screen.getByRole('button', { name: 'Tocar a base' }));
    const [{ steps, options }] = played as [(typeof played)[number]];
    expect(options?.loop).toBe(true);
    // Four beats a chord at 90 BPM; the bass only on the first.
    expect(steps).toHaveLength(16);
    expect(steps[0]!.seconds).toBeCloseTo(60 / 90);
    expect(steps[0]!.pitches.map(pitchToString)).toEqual(['G2', 'G3', 'B3', 'D4']);
    expect(steps[1]!.pitches.map(pitchToString)).toEqual(['G3', 'B3', 'D4']);
    act(() => options!.onStep!(5));
    expect(chords.getByText('C')).toHaveAttribute('aria-current', 'step');

    fireEvent.click(screen.getByRole('button', { name: 'Parar' }));
    expect(stop).toHaveBeenCalled();
    expect(await screen.findByRole('button', { name: 'Tocar a base' })).toBeInTheDocument();
  });
});
