import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { AudioEngine } from '../../audio/index.ts';
import type { NotationStyle } from '../../core/notation/index.ts';
import { pitchToString } from '../../core/pitch/index.ts';
import { loadInstruments } from '../../lessons/instruments.ts';
import { loadPracticeExercises } from '../../lessons/practice.ts';
import { PracticeView } from './practice-view.tsx';

function renderPractice(notation: NotationStyle = 'letters') {
  const audio = {
    playTogether: vi.fn<AudioEngine['playTogether']>(),
    playSequence: vi.fn<AudioEngine['playSequence']>(() => Promise.resolve()),
    stop: vi.fn(),
    startMetronome: vi.fn(),
    stopMetronome: vi.fn(),
    metronomeBeat: vi.fn<AudioEngine['metronomeBeat']>(() => undefined),
    holdNote: vi.fn<AudioEngine['holdNote']>(),
    playSteps: vi.fn<AudioEngine['playSteps']>(() => Promise.resolve(true)),
    playMeasures: vi.fn<AudioEngine['playMeasures']>(() => Promise.resolve(true)),
    setVolume: vi.fn(),
  };
  const guitar = loadInstruments().find(({ id }) => id === 'guitar-6-standard')!;
  const onAnswer = vi.fn<(exerciseType: string, correct: boolean) => void>();
  render(
    <PracticeView
      onAnswer={onAnswer}
      bestBpm={{}}
      onGoodRound={vi.fn()}
      exercises={loadPracticeExercises()}
      instrument={guitar}
      notation={notation}
      audio={audio}
      random={() => 0}
    />,
  );
  return { audio, onAnswer };
}

function start(title: string) {
  fireEvent.click(screen.getByRole('button', { name: title }));
}

function options(): HTMLElement[] {
  return within(screen.getByRole('group', { name: 'Respostas' })).getAllByRole('button');
}

/** The names shown on the neck. */
function marks(): string[] {
  return (
    within(screen.getByRole('region', { name: /Braço/ }))
      .getAllByRole('button')
      // Without the hidden hint for screen readers, like "(tônica)".
      .map((button) => button.textContent.replace(/\(.*\)/, '').trim())
  );
}

describe('IdentifyPlayer', () => {
  it('asks about a chord with four options and the notes on the neck, without names', () => {
    renderPractice();
    start('Tríades: maior, menor, diminuta e aumentada');
    expect(screen.getByText('Que acorde é este?')).toBeInTheDocument();
    expect(
      options()
        .map((option) => option.textContent)
        .sort(),
    ).toEqual(['Aumentado', 'Diminuto', 'Maior', 'Menor']);
    expect(marks().length).toBeGreaterThan(2);
    expect(marks().every((text) => text === '')).toBe(true);
    expect(screen.getByRole('button', { name: 'Próxima' })).toBeDisabled();
  });

  it('plays a chord all at once and a scale note by note', () => {
    const { audio } = renderPractice();
    start('Tríades: maior, menor, diminuta e aumentada');
    fireEvent.click(screen.getByRole('button', { name: 'Ouvir' }));
    expect(audio.playTogether.mock.lastCall![0].length).toBe(3);

    fireEvent.click(screen.getByRole('button', { name: 'Voltar aos exercícios' }));
    start('Escalas: maior, menor, pentatônicas e blues');
    fireEvent.click(screen.getByRole('button', { name: 'Ouvir' }));
    const [pitches] = audio.playSequence.mock.lastCall!;
    expect(pitchToString(pitches.at(-1)!).slice(0, -1)).toBe(
      pitchToString(pitches[0]!).slice(0, -1),
    );
  });

  it('gives the answer right away, names the notes and counts it', () => {
    renderPractice();
    start('Intervalos: terças, quarta e quinta');
    expect(screen.getByText('Que intervalo é este?')).toBeInTheDocument();
    const [first] = options();
    fireEvent.click(first!);

    const feedback = screen.getByText(/^(Certo! É|Não: é)/);
    expect(feedback).toHaveTextContent(
      /A partir de [A-G]: [A-G][♯♭]?, [A-G][♯♭]? \(graus 1, ♭?\d\)\./,
    );
    expect(options().every((option) => (option as HTMLButtonElement).disabled)).toBe(true);
    expect(options().filter((option) => option.dataset.result === 'right')).toHaveLength(1);
    expect(marks().every((text) => text !== '')).toBe(true);
    expect(screen.getByText(/Acertos: [01] de 1/)).toBeInTheDocument();
  });

  it('marks a wrong choice, and goes on to another question', () => {
    renderPractice();
    start('Acordes com sétima');
    const right = () => options().find((option) => option.dataset.result === 'right');
    fireEvent.click(options()[0]!);
    const answer = right()!.textContent;
    const wasRight = options()[0]!.textContent === answer;
    expect(screen.getByText(`Acertos: ${wasRight ? 1 : 0} de 1`)).toBeInTheDocument();
    if (!wasRight) expect(options()[0]).toHaveAttribute('data-result', 'wrong');

    fireEvent.click(screen.getByRole('button', { name: 'Próxima' }));
    expect(options().every((option) => !(option as HTMLButtonElement).disabled)).toBe(true);
    expect(screen.queryByText(/^(Certo! É|Não: é)/)).not.toBeInTheDocument();
  });

  it('writes the names in solfège', () => {
    renderPractice('solfege');
    start('Escalas: maior, menor, pentatônicas e blues');
    fireEvent.click(options()[0]!);
    expect(screen.getByText(/A partir de (Dó|Ré|Mi|Fá|Sol|Lá|Si):/)).toBeInTheDocument();
  });
});
