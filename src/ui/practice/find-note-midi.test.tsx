import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { AudioEngine } from '../../audio/index.ts';
import { pitchToMidi, type Pitch } from '../../core/pitch/index.ts';
import { findNote } from '../../exercises/find-note.ts';
import { loadInstruments } from '../../lessons/instruments.ts';
import { createInMemoryMidi } from '../../platform/memory/index.ts';
import { MidiError } from '../../platform/index.ts';
import { FindNotePlayer } from './find-note-player.tsx';

const guitar = loadInstruments().find(({ id }) => id === 'guitar-6-standard')!;
const params = { strings: [5], notes: 'natural', maxFret: 12 } as const;

function setup() {
  const midi = createInMemoryMidi();
  const playTogether = vi.fn();
  const audio = { playTogether, stop: vi.fn() } as unknown as AudioEngine;
  const onAnswer = vi.fn();
  render(
    <FindNotePlayer
      title="Ache a nota"
      params={params}
      instrument={guitar}
      notation="letters"
      audio={audio}
      random={() => 0.3}
      onAnswer={onAnswer}
      onBack={vi.fn()}
      backText="Voltar"
      midi={midi}
    />,
  );
  const question = findNote.generate(params, { instrument: guitar, random: () => 0.3 });
  return { midi, playTogether, onAnswer, question };
}

describe('FindNotePlayer on a MIDI keyboard (US-1105)', () => {
  it('answers with the key pressed, in any octave, and sounds it', async () => {
    const { midi, playTogether, onAnswer, question } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Usar teclado MIDI' }));
    expect(await screen.findByText(/Conectado: Teclado de teste/)).toBeInTheDocument();
    // The note asked for, three octaves up from MIDI 36: still right.
    const asked = pitchToMidi({ note: question.note, octave: 2 }) + 36;
    act(() => midi.press(asked));
    expect(onAnswer).toHaveBeenCalledWith(true);
    const [played] = playTogether.mock.calls[0] as [readonly Pitch[]];
    expect(played.map(pitchToMidi)).toEqual([asked]);

    fireEvent.click(screen.getByRole('button', { name: 'Desligar teclado MIDI' }));
    expect(midi.listening).toBe(false);
  });

  it('says when no keyboard is connected, and when MIDI is missing', async () => {
    const { midi } = setup();
    midi.connect([]);
    fireEvent.click(screen.getByRole('button', { name: 'Usar teclado MIDI' }));
    expect(await screen.findByText(/Nenhum teclado MIDI conectado/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Desligar teclado MIDI' }));
    midi.fail(new MidiError('unavailable'));
    fireEvent.click(screen.getByRole('button', { name: 'Usar teclado MIDI' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/não tem MIDI/);
  });
});
