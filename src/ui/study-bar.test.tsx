import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Streak } from '../progress/index.ts';
import { StudyBar } from './study-bar.tsx';

function value(name: string) {
  return screen.getByText(name).nextElementSibling;
}

describe('StudyBar (US-905)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 4, 23, 58));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts from nothing and says how a day counts', () => {
    render(<StudyBar streak={undefined} score={0} />);
    expect(value('Sequência')).toHaveTextContent('0 dias');
    expect(value('Hoje')).toHaveTextContent('0 de 10 respostas');
    expect(value('Pontos')).toHaveTextContent('0');
    expect(screen.getByText(/1 lição ou 10 respostas/)).toBeInTheDocument();
  });

  it('shows the streak, the answers of today and the points', () => {
    const streak = { current: 1, lastDay: '2026-12-03', today: { day: '2026-12-04', answers: 6 } };
    render(<StudyBar streak={streak} score={1240} />);
    expect(value('Sequência')).toHaveTextContent('1 dia');
    expect(value('Hoje')).toHaveTextContent('6 de 10 respostas');
    expect(value('Pontos')).toHaveTextContent('1.240');
  });

  it('follows the clock while the app is open', () => {
    const streak: Streak = { current: 4, lastDay: '2026-12-04' };
    render(<StudyBar streak={streak} score={0} />);
    expect(value('Hoje')).toHaveTextContent('Já conta');
    act(() => {
      vi.advanceTimersByTime(3 * 60_000);
    });
    expect(value('Hoje')).toHaveTextContent('0 de 10 respostas');
    expect(value('Sequência')).toHaveTextContent('4 dias');
  });

  it('looks at the clock when the user comes back to the app', () => {
    const streak: Streak = { current: 4, lastDay: '2026-12-04' };
    render(<StudyBar streak={streak} score={0} />);
    vi.setSystemTime(new Date(2026, 11, 6, 9));
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(value('Sequência')).toHaveTextContent('0 dias');
  });
});
