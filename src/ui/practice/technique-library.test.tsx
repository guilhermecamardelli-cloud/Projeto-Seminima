import { act, fireEvent, render, screen } from '@testing-library/react';
import type { AudioEngine, StepOptions } from '../../audio/index.ts';
import type { TimedStep } from '../../core/sequence/index.ts';
import { describe, expect, it, vi } from 'vitest';
import { loadInstruments } from '../../lessons/instruments.ts';
import { loadTechniques } from '../../lessons/techniques.ts';
import type { CreateScoreRenderer, TablatureScore } from '../score/score-renderer.ts';
import { TechniqueLibrary } from './technique-library.tsx';

const guitar = loadInstruments()[0]!;

function fakeScore() {
  const highlighted: (number | undefined)[] = [];
  const createScore = vi.fn<CreateScoreRenderer>(() =>
    Promise.resolve({
      show: () => Promise.resolve(),
      highlight: (step) => highlighted.push(step),
      destroy: () => {},
    }),
  );
  return { createScore, highlighted };
}

/** Plays nothing: it keeps what it was asked, and ends when the test says so. */
function fakeAudio() {
  const played: { steps: readonly TimedStep[]; options: StepOptions | undefined }[] = [];
  let finish: ((finished: boolean) => void) | undefined;
  const stop = vi.fn(() => finish?.(false));
  const playSteps = vi.fn((steps: readonly TimedStep[], options?: StepOptions) => {
    played.push({ steps, options });
    return new Promise<boolean>((resolve) => (finish = resolve));
  });
  const audio = { playSteps, stop } as unknown as AudioEngine;
  return { audio, played, stop, end: () => finish?.(true) };
}

describe('TechniqueLibrary (US-801)', () => {
  it('opens a technique with its text and each graded exercise drawn, and closes it', async () => {
    const shown: TablatureScore[] = [];
    const createScore = vi.fn<CreateScoreRenderer>(() =>
      Promise.resolve({
        show: (score) => {
          shown.push(score);
          return Promise.resolve();
        },
        highlight: () => {},
        destroy: () => {},
      }),
    );
    render(
      <TechniqueLibrary
        techniques={loadTechniques()}
        instrument={guitar}
        createScore={createScore}
        theme="measure"
        audio={fakeAudio().audio}
      />,
    );
    expect(createScore).not.toHaveBeenCalled();
    const bends = screen.getByRole('button', { name: 'Bends: puxando a corda' });
    fireEvent.click(bends);
    expect(bends).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/o dedo empurra ou puxa a corda/)).toBeInTheDocument();
    expect(screen.getAllByText(/^Comece em 60 BPM/)).toHaveLength(3);
    expect(
      await screen.findByRole('img', { name: /^Nível 1: bend de um tom/ }),
    ).toBeInTheDocument();
    await vi.waitFor(() => expect(shown).toHaveLength(3));
    fireEvent.click(bends);
    expect(screen.queryByText(/o dedo empurra ou puxa a corda/)).not.toBeInTheDocument();
  });

  it('plays an exercise at the tempo chosen, marking the step that sounds (US-802)', async () => {
    const { createScore, highlighted } = fakeScore();
    const { audio, played, stop, end } = fakeAudio();
    render(
      <TechniqueLibrary
        techniques={loadTechniques()}
        instrument={guitar}
        createScore={createScore}
        theme="measure"
        audio={audio}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Bends: puxando a corda' }));
    const tempo = screen.getByRole('slider', {
      name: 'Andamento de Nível 1: bend de um tom na corda 3, comparando com a nota alvo',
    });
    expect(tempo).toHaveAttribute('min', '60');
    fireEvent.change(tempo, { target: { value: '80' } });
    expect(screen.getByText('80 BPM')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Tocar Nível 1: bend de um tom na corda 3, comparando com a nota alvo',
      }),
    );
    const [{ steps, options }] = played as [(typeof played)[number]];
    // A half note at 80 BPM lasts 1.5 seconds, and the bend sounds as a rise of a whole tone.
    expect(steps[0]).toMatchObject({ seconds: 1.5, bend: 2 });
    act(() => options!.onStep!(1));
    await vi.waitFor(() => expect(highlighted).toContain(1));
    expect(tempo).toBeDisabled();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Parar Nível 1: bend de um tom na corda 3, comparando com a nota alvo',
      }),
    );
    expect(stop).toHaveBeenCalled();
    expect(
      await screen.findByRole('button', {
        name: 'Tocar Nível 1: bend de um tom na corda 3, comparando com a nota alvo',
      }),
    ).toBeInTheDocument();
    end();
  });

  it('stops the sound when another technique is opened', () => {
    const { audio, stop } = fakeAudio();
    render(
      <TechniqueLibrary
        techniques={loadTechniques()}
        instrument={guitar}
        createScore={fakeScore().createScore}
        theme="measure"
        audio={audio}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Bends: puxando a corda' }));
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Tocar Nível 1: bend de um tom na corda 3, comparando com a nota alvo',
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: /^Slide/ }));
    expect(stop).toHaveBeenCalled();
  });
});
