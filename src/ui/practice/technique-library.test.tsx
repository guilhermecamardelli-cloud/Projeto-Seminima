import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { loadInstruments } from '../../lessons/instruments.ts';
import { loadTechniques } from '../../lessons/techniques.ts';
import type { CreateScoreRenderer, TablatureScore } from '../score/score-renderer.ts';
import { TechniqueLibrary } from './technique-library.tsx';

const guitar = loadInstruments()[0]!;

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
});
