import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createInMemoryFiles } from '../../platform/memory/index.ts';
import { EMPTY_PROGRESS, exportProgress, type Progress } from '../../progress/index.ts';
import { ProgressFile } from './progress-file.tsx';

const mine: Progress = {
  ...EMPTY_PROGRESS,
  completedLessons: ['m1-l1'],
  exerciseStats: { 'find-note': { attempts: 4, correct: 3 } },
  score: { total: 30 },
};
const other: Progress = {
  ...EMPTY_PROGRESS,
  completedLessons: ['m1-l1', 'm1-l2', 'm1-l3'],
  exerciseStats: { 'find-note': { attempts: 20, correct: 18 } },
  score: { total: 180 },
  settings: { theme: 'wood' },
};
const file = (text: string, name = 'seminima-progresso-2026-12-15.json') => ({
  name,
  bytes: new TextEncoder().encode(text),
});

async function click(name: string) {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name }));
    await Promise.resolve();
  });
}

describe('ProgressFile (US-1103)', () => {
  it('exports the progress to a JSON file named by the day', async () => {
    const files = createInMemoryFiles([]);
    render(<ProgressFile progress={mine} files={files} onReplace={vi.fn()} />);
    await click('Exportar progresso');
    const saved = files.saved[0]!;
    expect(saved.name).toMatch(/^seminima-progresso-\d{4}-\d{2}-\d{2}\.json$/);
    expect(saved.type).toBe('application/json');
    expect(JSON.parse(saved.text)).toMatchObject({ app: 'seminima', progress: mine });
    expect(screen.getByRole('status')).toHaveTextContent(`Arquivo criado: ${saved.name}`);
  });

  it('shows both progresses and replaces this one only when confirmed', async () => {
    const onReplace = vi.fn<(progress: Progress) => void>();
    const files = createInMemoryFiles([
      file(exportProgress(other, 'x')),
      file(exportProgress(other, 'x')),
    ]);
    render(<ProgressFile progress={mine} files={files} onReplace={onReplace} />);

    await click('Importar progresso');
    expect(files.asked[0]).toEqual(['.json']);
    const question = screen.getByRole('group', {
      name: 'Trocar o progresso deste app pelo do arquivo?',
    });
    const rows = within(question)
      .getAllByRole('row')
      .map((row) => row.textContent);
    expect(rows).toEqual([
      'Neste appNo arquivo',
      'Lições concluídas13',
      'Pontos30180',
      'Respostas420',
    ]);
    await click('Cancelar');
    expect(onReplace).not.toHaveBeenCalled();
    expect(screen.queryByRole('group')).not.toBeInTheDocument();

    await click('Importar progresso');
    await click('Trocar');
    expect(onReplace).toHaveBeenCalledWith(other);
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Progresso importado.');
  });

  it('does nothing when the user cancels the file dialog', async () => {
    const onReplace = vi.fn();
    render(<ProgressFile progress={mine} files={createInMemoryFiles([])} onReplace={onReplace} />);
    await click('Importar progresso');
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('says why a file cannot be imported, and changes nothing', async () => {
    const onReplace = vi.fn();
    const envelope = (progress: unknown) =>
      JSON.stringify({ app: 'seminima', kind: 'progress', exportedAt: 'x', progress });
    const files = createInMemoryFiles([
      file('a song, not progress', 'song.json'),
      file(envelope({ schemaVersion: 1 })),
      file(envelope({ ...EMPTY_PROGRESS, schemaVersion: 99 })),
    ]);
    render(<ProgressFile progress={mine} files={files} onReplace={onReplace} />);
    await click('Importar progresso');
    expect(screen.getByRole('alert')).toHaveTextContent('não é um progresso exportado');
    await click('Importar progresso');
    expect(screen.getByRole('alert')).toHaveTextContent('está danificado');
    await click('Importar progresso');
    expect(screen.getByRole('alert')).toHaveTextContent('versão mais nova');
    expect(onReplace).not.toHaveBeenCalled();
  });
});
