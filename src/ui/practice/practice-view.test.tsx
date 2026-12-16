import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { AudioEngine } from '../../audio/index.ts';
import type { NotationStyle } from '../../core/notation/index.ts';
import { pitchToString } from '../../core/pitch/index.ts';
import { loadInstruments } from '../../lessons/instruments.ts';
import { loadPracticeExercises } from '../../lessons/practice.ts';
import { PracticeView } from './practice-view.tsx';

/** Chance 0 asks for C on string 6, the first of the 14 questions (strings 6 and 5). */
function renderPractice(notation: NotationStyle = 'letters', chance = 0) {
  const audio = {
    playTogether: vi.fn<AudioEngine['playTogether']>(),
    playSequence: vi.fn(() => Promise.resolve()),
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
      random={() => chance}
    />,
  );
  return { audio, onAnswer };
}

/** The spots of one string, from the open string up. */
function spots(string: number): HTMLElement[] {
  const row = screen.getByRole('rowheader', { name: `Corda ${string}` }).closest('tr')!;
  return within(row).queryAllByRole('button');
}

function start(title: string) {
  fireEvent.click(screen.getByRole('button', { name: title }));
}

describe('PracticeView', () => {
  it('lists the exercises of content/practice', () => {
    renderPractice();
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Notas naturais nas cordas 6 e 5',
      'Notas naturais em todas as cordas',
      'Todas as notas, com sustenidos e bemóis',
      'Intervalos: terças, quarta e quinta',
      'Todos os intervalos até a oitava',
      'Escalas: maior, menor, pentatônicas e blues',
      'Tríades: maior, menor, diminuta e aumentada',
      'Acordes com sétima',
      'Treino com metrônomo: escala maior',
      'Treino com metrônomo: pentatônica menor',
      'Ouvido: intervalos até a oitava',
      'Ouvido: tríades',
      'Ouvido: acordes com sétima',
    ]);
  });

  it('plays an ear question by itself and shows the neck only after the answer (US-604)', () => {
    const { audio } = renderPractice();
    start('Ouvido: tríades');
    expect(screen.getByText('Que acorde você ouviu?')).toBeInTheDocument();
    expect(audio.playTogether).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('region', { name: /Braço/ })).not.toBeInTheDocument();
    const options = within(screen.getByRole('group', { name: 'Respostas' })).getAllByRole('button');
    fireEvent.click(options[0]!);
    expect(screen.getByRole('region', { name: /Braço/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Ouvir' }));
    expect(audio.playTogether).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole('button', { name: 'Próxima' }));
    expect(audio.playTogether).toHaveBeenCalledTimes(3);
  });

  it('asks for a note and offers only the frets of that string', () => {
    renderPractice();
    start('Notas naturais nas cordas 6 e 5');
    expect(screen.getByText('Toque C na corda 6.')).toBeInTheDocument();
    expect(spots(6)).toHaveLength(13);
    expect(spots(5)).toHaveLength(0);
    expect(screen.getByRole('button', { name: 'Próxima' })).toBeDisabled();
  });

  it('says right away when the answer is right, plays it and counts it', () => {
    const { audio, onAnswer } = renderPractice();
    start('Notas naturais nas cordas 6 e 5');
    fireEvent.click(spots(6)[8]!);
    expect(pitchToString(audio.playTogether.mock.lastCall![0][0]!)).toBe('C3');
    expect(screen.getByText('Certo! C na corda 6 fica na casa 8.')).toBeInTheDocument();
    expect(screen.getByText('Acertos: 1 de 1')).toBeInTheDocument();
    fireEvent.click(spots(6)[1]!); // already answered: it does not count
    expect(onAnswer.mock.calls).toEqual([['find-note', true]]);
  });

  it('shows where the note was after a mistake, and goes on to another question', () => {
    renderPractice();
    start('Notas naturais nas cordas 6 e 5');
    fireEvent.click(spots(6)[8]!);
    fireEvent.click(screen.getByRole('button', { name: 'Próxima' }));
    expect(screen.getByText('Toque D na corda 6.')).toBeInTheDocument();

    fireEvent.click(spots(6)[0]!);
    expect(screen.getByText('Não: aí é E. D na corda 6 fica na casa 10.')).toBeInTheDocument();
    expect(spots(6)[10]).toHaveTextContent('D');
    expect(screen.getByText('Acertos: 1 de 2')).toBeInTheDocument();

    // A second touch only plays the note: the answer is already given.
    fireEvent.click(spots(6)[10]!);
    expect(screen.getByText('Acertos: 1 de 2')).toBeInTheDocument();
  });

  it('names both places when the note is on the open string and at fret 12', () => {
    renderPractice('letters', 2.5 / 14);
    start('Notas naturais nas cordas 6 e 5');
    expect(screen.getByText('Toque E na corda 6.')).toBeInTheDocument();
    fireEvent.click(spots(6)[12]!);
    expect(
      screen.getByText('Certo! E na corda 6 fica na corda solta e na casa 12.'),
    ).toBeInTheDocument();
  });

  it('writes the question and the answer in solfège', () => {
    renderPractice('solfege');
    start('Notas naturais nas cordas 6 e 5');
    expect(screen.getByText('Toque Dó na corda 6.')).toBeInTheDocument();
    fireEvent.click(spots(6)[0]!);
    expect(screen.getByText('Não: aí é Mi. Dó na corda 6 fica na casa 8.')).toBeInTheDocument();
  });

  it('goes back to the list, and a new start counts from zero', () => {
    renderPractice();
    start('Notas naturais nas cordas 6 e 5');
    fireEvent.click(spots(6)[8]!);
    fireEvent.click(screen.getByRole('button', { name: 'Voltar aos exercícios' }));
    start('Notas naturais nas cordas 6 e 5');
    expect(screen.getByText('Acertos: 0 de 0')).toBeInTheDocument();
  });
});
