import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { AudioEngine } from '../../audio/index.ts';
import type { NotationStyle } from '../../core/notation/index.ts';
import { parseNote } from '../../core/pitch/index.ts';
import type { MetronomeDrillParams } from '../../exercises/index.ts';
import { loadInstruments } from '../../lessons/instruments.ts';
import { DrillPlayer } from './drill-player.tsx';

const cMajor: MetronomeDrillParams = {
  root: parseNote('C'),
  scale: 'major',
  value: 'eighth',
  startBpm: 60,
  step: 5,
  frets: [2, 5],
};

function renderDrill({
  params = cMajor,
  notation = 'letters',
  bestBpm = {},
}: {
  params?: MetronomeDrillParams;
  notation?: NotationStyle;
  bestBpm?: Record<string, number>;
} = {}) {
  let end: (finished: boolean) => void = () => {};
  const audio = {
    playTogether: vi.fn<AudioEngine['playTogether']>(),
    playSequence: vi.fn(() => Promise.resolve()),
    stop: vi.fn(() => end(false)),
    startMetronome: vi.fn(),
    stopMetronome: vi.fn(),
    metronomeBeat: vi.fn<AudioEngine['metronomeBeat']>(() => undefined),
    holdNote: vi.fn<AudioEngine['holdNote']>(),
    playSteps: vi.fn<AudioEngine['playSteps']>(() => Promise.resolve(true)),
    playMeasures: vi.fn<AudioEngine['playMeasures']>(
      () =>
        new Promise((resolve) => {
          end = resolve;
        }),
    ),
    setVolume: vi.fn(),
  };
  const onAnswer = vi.fn<(correct: boolean) => void>();
  const onGoodRound = vi.fn<(drill: string, bpm: number) => void>();
  const view = render(
    <DrillPlayer
      title="Treino"
      params={params}
      instrument={loadInstruments()[0]!}
      notation={notation}
      audio={audio}
      bestBpm={bestBpm}
      onGoodRound={onGoodRound}
      onAnswer={onAnswer}
      onBack={vi.fn()}
      backText="Voltar"
    />,
  );
  const beat = (measure: number, number: number) =>
    act(() => audio.playMeasures.mock.lastCall![2]!(measure, number));
  const finish = () => act(() => Promise.resolve(end(true)));
  return { audio, onAnswer, onGoodRound, beat, finish, ...view };
}

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('DrillPlayer', () => {
  it('says what to play and shows the scale only where it is played', () => {
    renderDrill();
    expect(screen.getByText('C maior, em colcheias: 60 BPM.')).toBeInTheDocument();
    expect(screen.getByText(/Conte 4 cliques/)).toBeInTheDocument();
    expect(screen.getByText('Ainda sem recorde')).toBeInTheDocument();
    const row = screen.getByRole('rowheader', { name: 'Corda 5' }).closest('tr')!;
    const frets = within(row).getAllByRole('button');
    expect(frets.map((button) => button.dataset['fret'])).toEqual(['2', '3', '5']);
  });

  it('counts one measure, then plays two, and asks how it went', async () => {
    const { audio, beat, finish } = renderDrill();
    click('Começar a rodada');
    expect(audio.playMeasures.mock.lastCall?.slice(0, 2)).toEqual([
      { bpm: 60, timeSignature: '4/4', subdivision: 1 },
      3,
    ]);
    beat(1, 4);
    expect(screen.getByText('Contagem…')).toBeInTheDocument();
    expect(screen.getByText('4', { selector: 'p' })).toBeInTheDocument();
    beat(2, 1);
    expect(screen.getByText('Toque!')).toBeInTheDocument();
    await finish();
    expect(screen.getByText('Conseguiu tocar no tempo até o fim?')).toBeInTheDocument();
  });

  it('gets faster after a good round, tells of it, and ends after a bad one', async () => {
    const { audio, onAnswer, onGoodRound, finish } = renderDrill();
    click('Começar a rodada');
    await finish();
    click('Consegui');
    expect(onGoodRound.mock.calls).toEqual([['C-major-eighth', 60]]);
    expect(screen.getByText(/65 BPM/)).toBeInTheDocument();

    click('Começar a rodada');
    expect(audio.playMeasures.mock.lastCall?.[0].bpm).toBe(65);
    await finish();
    click('Não consegui');
    expect(onAnswer.mock.calls).toEqual([[true], [false]]);
    expect(onGoodRound).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Fim do treino. Desta vez você chegou a 60 BPM.')).toBeInTheDocument();

    click('Treinar de novo');
    expect(screen.getByText(/60 BPM\.$/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Começar a rodada' })).toBeInTheDocument();
  });

  it('does not talk of a tempo when no round went well', async () => {
    const { finish } = renderDrill();
    click('Começar a rodada');
    await finish();
    click('Não consegui');
    expect(screen.getByText(/sem o metrônomo algumas vezes/)).toBeInTheDocument();
  });

  it('does not count a round that was stopped', async () => {
    const { onAnswer } = renderDrill();
    click('Começar a rodada');
    click('Parar a rodada');
    expect(await screen.findByRole('button', { name: 'Começar a rodada' })).toBeInTheDocument();
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it('stops the round when the user leaves', () => {
    const { audio, unmount } = renderDrill();
    click('Começar a rodada');
    unmount();
    expect(audio.stop).toHaveBeenCalled();
  });

  it('shows the record of this drill, and follows the notation', () => {
    renderDrill({ notation: 'solfege', bestBpm: { 'C-major-eighth': 92, 'A-blues-eighth': 70 } });
    expect(screen.getByText('Recorde: 92 BPM')).toBeInTheDocument();
    expect(screen.getByText('Dó maior, em colcheias: 60 BPM.')).toBeInTheDocument();
  });
});
