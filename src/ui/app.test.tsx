import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { AudioEngine } from '../audio/index.ts';
import { APP_NAME } from '../config/app.ts';
import { loadInstruments } from '../lessons/instruments.ts';
import { loadCurriculum } from '../lessons/lessons.ts';
import { loadPracticeExercises } from '../lessons/practice.ts';
import { App } from './app.tsx';

const audio: AudioEngine = {
  playTogether: vi.fn(),
  playSequence: vi.fn(() => Promise.resolve()),
  stop: vi.fn(),
  startMetronome: vi.fn(),
  stopMetronome: vi.fn(),
  setVolume: vi.fn(),
};

describe('App', () => {
  it('shows the app name as the main heading', () => {
    render(
      <App
        instruments={loadInstruments()}
        voicings={[]}
        practice={loadPracticeExercises()}
        curriculum={loadCurriculum()}
        audio={audio}
      />,
    );
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(APP_NAME);
  });

  it('shows the tagline from the strings file', () => {
    render(
      <App
        instruments={loadInstruments()}
        voicings={[]}
        practice={loadPracticeExercises()}
        curriculum={loadCurriculum()}
        audio={audio}
      />,
    );
    expect(
      screen.getByText('Teoria musical aplicada ao braço do instrumento.'),
    ).toBeInTheDocument();
  });

  it('opens on the guitar', () => {
    render(
      <App
        instruments={loadInstruments()}
        voicings={[]}
        practice={loadPracticeExercises()}
        curriculum={loadCurriculum()}
        audio={audio}
      />,
    );
    expect(screen.getByRole('table', { name: /Guitarra/ })).toBeInTheDocument();
  });

  it('starts in the Compasso look and the switch changes to Madeira and back', () => {
    const { container } = render(
      <App
        instruments={loadInstruments()}
        voicings={[]}
        practice={loadPracticeExercises()}
        curriculum={loadCurriculum()}
        audio={audio}
      />,
    );
    const page = container.firstElementChild;
    const themeSwitch = screen.getByRole('switch', { name: 'Visual Madeira' });
    expect(page).toHaveAttribute('data-theme', 'measure');
    expect(themeSwitch).not.toBeChecked();

    fireEvent.click(themeSwitch);
    expect(page).toHaveAttribute('data-theme', 'wood');
    expect(themeSwitch).toBeChecked();

    fireEvent.click(themeSwitch);
    expect(page).toHaveAttribute('data-theme', 'measure');
  });

  it('starts in letters and the switch changes to solfège and back, keeping the choices', () => {
    render(
      <App
        instruments={loadInstruments()}
        voicings={[]}
        practice={loadPracticeExercises()}
        curriculum={loadCurriculum()}
        audio={audio}
      />,
    );
    const root = screen.getByLabelText<HTMLSelectElement>('Tônica');
    const notationSwitch = screen.getByRole('switch', { name: /solfejo/ });
    const rootText = () => root.selectedOptions[0]?.textContent;
    fireEvent.change(root, { target: { value: 'G#' } });
    expect(notationSwitch).not.toBeChecked();
    expect(rootText()).toBe('G♯');

    fireEvent.click(notationSwitch);
    expect(notationSwitch).toBeChecked();
    expect(rootText()).toBe('Sol♯');

    fireEvent.click(notationSwitch);
    expect(rootText()).toBe('G♯');
  });

  it('keeps the choices on the fretboard when the look changes', () => {
    render(
      <App
        instruments={loadInstruments()}
        voicings={[]}
        practice={loadPracticeExercises()}
        curriculum={loadCurriculum()}
        audio={audio}
      />,
    );
    fireEvent.click(screen.getByRole('radio', { name: 'Grau' }));
    fireEvent.click(screen.getByRole('switch', { name: 'Visual Madeira' }));
    expect(screen.getByRole('radio', { name: 'Grau' })).toBeChecked();
  });

  it('has the Explore and Practice tabs, and each one keeps its choices', () => {
    render(
      <App
        instruments={loadInstruments()}
        voicings={[]}
        practice={loadPracticeExercises()}
        curriculum={loadCurriculum()}
        audio={audio}
      />,
    );
    const explore = screen.getByRole('tab', { name: 'Explorar' });
    const practice = screen.getByRole('tab', { name: 'Praticar' });
    expect(explore).toHaveAttribute('aria-selected', 'true');
    fireEvent.click(screen.getByRole('radio', { name: 'Grau' }));

    fireEvent.click(practice);
    expect(screen.getByRole('heading', { name: 'Exercícios' })).toBeVisible();
    expect(screen.queryByRole('radio', { name: 'Grau' })).not.toBeInTheDocument();

    fireEvent.keyDown(practice, { key: 'ArrowLeft' });
    expect(explore).toHaveAttribute('aria-selected', 'true');
    expect(explore).toHaveFocus();
    expect(screen.getByRole('radio', { name: 'Grau' })).toBeChecked();
  });

  it('practices on the instrument chosen in Explore', () => {
    render(
      <App
        instruments={loadInstruments()}
        voicings={[]}
        practice={loadPracticeExercises()}
        curriculum={loadCurriculum()}
        audio={audio}
      />,
    );
    const select = screen.getByRole('combobox', { name: 'Instrumento' });
    fireEvent.change(select, { target: { value: 'classical-nylon-standard' } });
    fireEvent.click(screen.getByRole('tab', { name: 'Praticar' }));
    fireEvent.click(screen.getByRole('button', { name: 'Notas naturais em todas as cordas' }));
    expect(
      screen.getByText('No instrumento: Violão de nylon (afinação padrão).'),
    ).toBeInTheDocument();
  });

  it('has a Lessons tab, and a concluded lesson keeps its mark while the app is open', () => {
    render(
      <App
        instruments={loadInstruments()}
        voicings={[]}
        practice={loadPracticeExercises()}
        curriculum={loadCurriculum()}
        audio={audio}
      />,
    );
    fireEvent.click(screen.getByRole('tab', { name: 'Lições' }));
    fireEvent.click(screen.getByRole('button', { name: 'O alfabeto musical' }));
    fireEvent.click(screen.getByRole('button', { name: 'Concluir lição' }));
    expect(screen.getByText('Lição concluída ✓')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Explorar' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Lições' }));
    fireEvent.click(screen.getByRole('button', { name: 'Voltar às lições' }));
    expect(
      screen.getByRole('button', { name: /O alfabeto musical.*concluída/ }),
    ).toBeInTheDocument();
  });
});
