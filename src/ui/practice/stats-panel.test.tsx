import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EMPTY_PROGRESS, type Progress } from '../../progress/index.ts';
import { StatsPanel } from './stats-panel.tsx';

const TODAY = '2026-12-14';

const progress: Progress = {
  ...EMPTY_PROGRESS,
  exerciseStats: {
    'find-note': { attempts: 8, correct: 6 },
    'identify-interval': { attempts: 3, correct: 1 },
    'some-new-type': { attempts: 1, correct: 1 },
  },
  answersByDay: {
    // Older than the last 14 days: not shown.
    '2026-11-20': { attempts: 5, correct: 5 },
    '2026-12-01': { attempts: 4, correct: 2 },
    [TODAY]: { attempts: 8, correct: 6 },
  },
  bpmHistory: {
    'A-minor-pentatonic-eighth': [
      { day: '2026-12-01', bpm: 60 },
      { day: TODAY, bpm: 72 },
    ],
  },
};

function tableAfter(title: string): string[] {
  const heading = screen.getByRole('heading', { name: title });
  const table = heading.nextElementSibling as HTMLElement;
  return within(table)
    .getAllByRole('row')
    .slice(1)
    .map((row) => row.textContent);
}

describe('StatsPanel (US-902)', () => {
  it('shows the hits by exercise type, the last days and the tempo records', () => {
    render(<StatsPanel progress={progress} today={TODAY} notation="letters" />);
    expect(tableAfter('Acerto por tipo de exercício')).toEqual([
      'Achar a nota875%',
      'Identificar intervalo333%',
      'some-new-type1100%',
    ]);
    expect(tableAfter('Últimos 14 dias')).toEqual(['14/12875%', '01/12450%']);
    expect(screen.getByText('72 BPM em 14/12', { exact: false }).closest('li')).toHaveTextContent(
      'A Pentatônica menor, colcheia 60 BPM em 01/12 → 72 BPM em 14/12',
    );
  });

  it('writes the root of a drill in solfège', () => {
    render(<StatsPanel progress={progress} today={TODAY} notation="solfege" />);
    expect(screen.getByText('Lá Pentatônica menor, colcheia')).toBeInTheDocument();
  });

  it('says where the numbers will appear when there are none', () => {
    render(<StatsPanel progress={EMPTY_PROGRESS} today={TODAY} notation="letters" />);
    expect(screen.getByText(/Ainda não há respostas/)).toBeInTheDocument();
    expect(screen.getByText('Nenhuma resposta nos últimos 14 dias.')).toBeInTheDocument();
    expect(screen.getByText(/recordes do treino com metrônomo/)).toBeInTheDocument();
  });
});
