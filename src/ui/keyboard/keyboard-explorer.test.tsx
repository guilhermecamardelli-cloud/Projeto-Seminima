import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { AudioEngine } from '../../audio/index.ts';
import { pitchToString, type Pitch } from '../../core/pitch/index.ts';
import { loadInstruments, loadKeyboards } from '../../lessons/instruments.ts';
import { KeyboardExplorer } from './keyboard-explorer.tsx';

function setup() {
  const playTogether = vi.fn();
  const audio = { playTogether, stop: vi.fn() } as unknown as AudioEngine;
  const onInstrumentChange = vi.fn();
  render(
    <KeyboardExplorer
      instruments={loadInstruments()}
      keyboards={loadKeyboards()}
      keyboardId="keyboard-61"
      onInstrumentChange={onInstrumentChange}
      notation="letters"
      audio={audio}
    />,
  );
  return { playTogether, onInstrumentChange };
}

describe('KeyboardExplorer (US-204)', () => {
  it('marks the scale on the keys, and plays a key when pressed', () => {
    const { playTogether } = setup();
    expect(screen.getAllByRole('button')).toHaveLength(61);
    // C major: every white key is marked, with its name.
    expect(screen.getByRole('button', { name: 'C4, C' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'C#4' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'E4, E' }));
    const [played] = playTogether.mock.calls[0] as [readonly Pitch[]];
    expect(played.map(pitchToString)).toEqual(['E4']);
  });

  it('shows a chord by degrees, and lets the instrument change', () => {
    const { onInstrumentChange } = setup();
    fireEvent.click(screen.getByRole('radio', { name: 'Acorde' }));
    fireEvent.change(screen.getByRole('combobox', { name: 'Raiz' }), {
      target: { value: 'D' },
    });
    fireEvent.click(screen.getByRole('radio', { name: 'Grau' }));
    expect(screen.getByRole('button', { name: 'F#4, 3' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'E4' })).toBeInTheDocument();
    fireEvent.change(screen.getByRole('combobox', { name: 'Instrumento' }), {
      target: { value: 'guitar-6-standard' },
    });
    expect(onInstrumentChange).toHaveBeenCalledWith('guitar-6-standard');
  });
});
