import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { AudioEngine, StepOptions } from '../../audio/index.ts';
import type { NotationStyle } from '../../core/notation/index.ts';
import { pitchToString, type Pitch } from '../../core/pitch/index.ts';
import { loadInstruments } from '../../lessons/instruments.ts';
import { loadVoicings } from '../../lessons/voicings.ts';
import type { CreateScoreRenderer, TablatureScore } from '../score/score-renderer.ts';
import { FretboardExplorer } from './fretboard-explorer.tsx';

/** Added for screen readers. */
const ROOT_HINT = ' (Tônica)';
const SCALE_HINT = ' (na escala)';
const CHORD_HINT = ' (no acorde)';

/** Makes no sound. A sequence lasts until the test ends it or something stops it. */
function fakeAudio() {
  let end = () => {};
  let endSteps: (finished: boolean) => void = () => {};
  let stepOptions: StepOptions = {};
  const stopAll = () => {
    end();
    endSteps(false);
  };
  const audio = {
    playTogether: vi.fn<AudioEngine['playTogether']>(stopAll),
    playSequence: vi.fn<AudioEngine['playSequence']>(
      () =>
        new Promise((resolve) => {
          end = resolve;
        }),
    ),
    playSteps: vi.fn<AudioEngine['playSteps']>(
      (_steps, options = {}) =>
        new Promise((resolve) => {
          stepOptions = options;
          endSteps = resolve;
        }),
    ),
    stop: vi.fn(stopAll),
    startMetronome: vi.fn<AudioEngine['startMetronome']>(),
    stopMetronome: vi.fn(),
    metronomeBeat: vi.fn<AudioEngine['metronomeBeat']>(() => undefined),
    holdNote: vi.fn<AudioEngine['holdNote']>(),
    playMeasures: vi.fn<AudioEngine['playMeasures']>(() => Promise.resolve(true)),
    setVolume: vi.fn<AudioEngine['setVolume']>(),
  };
  return {
    audio,
    endSequence: () => end(),
    /** As the engine does when a step starts to sound. */
    reachStep: (index: number) => stepOptions.onStep?.(index),
    endSteps: () => endSteps(true),
  };
}

/** No saved sequences: saving them is tested with the App, which keeps them. */
const library = {
  saved: [],
  save: vi.fn(() => 'new'),
  replace: vi.fn(),
  rename: vi.fn(),
  remove: vi.fn(),
};

function names(pitches: readonly Pitch[] | undefined): string | undefined {
  return pitches?.map(pitchToString).join(' ');
}

function noteButton(string: number, fret: number): HTMLElement {
  const row = screen.getByRole('rowheader', { name: `Corda ${string}` }).closest('tr')!;
  return within(within(row).getAllByRole('cell')[fret]!).getByRole('button');
}

/** Records what reaches the tablature: the real renderer needs a browser (ADR-0005). */
function fakeScore() {
  const shown: TablatureScore[] = [];
  const highlighted: (number | undefined)[] = [];
  const createScore: CreateScoreRenderer = () =>
    Promise.resolve({
      show: (score) => {
        shown.push(score);
        return Promise.resolve();
      },
      highlight: (step) => highlighted.push(step),
      destroy: () => {},
    });
  return { createScore, shown, highlighted };
}

function renderExplorer(notation: NotationStyle = 'letters') {
  const score = fakeScore();
  const fake = fakeAudio();
  const { audio } = fake;
  const onVolumeChange = vi.fn<(volume: number) => void>();
  render(
    <FretboardExplorer
      volume={0.8}
      onVolumeChange={onVolumeChange}
      instruments={loadInstruments()}
      voicings={loadVoicings(loadInstruments())}
      initialInstrumentId="guitar-6-standard"
      notation={notation}
      audio={audio}
      library={library}
      createScore={score.createScore}
      theme="measure"
    />,
  );
  return { ...fake, onVolumeChange, score };
}

/** What is written on one string, from the open string up. */
function labelsOnString(string: number): string[] {
  const row = screen.getByRole('rowheader', { name: `Corda ${string}` }).closest('tr')!;
  return within(row)
    .getAllByRole('cell')
    .map((cell) =>
      cell.textContent.replace(ROOT_HINT, '').replace(SCALE_HINT, '').replace(CHORD_HINT, ''),
    );
}

/** Frets of one string announced with the hint. */
function fretsWith(hint: string, string: number): number[] {
  const row = screen.getByRole('rowheader', { name: `Corda ${string}` }).closest('tr')!;
  return within(row)
    .getAllByRole('cell')
    .flatMap((cell, fret) => (cell.textContent.endsWith(hint) ? [fret] : []));
}

function choose(label: string, option: string) {
  const select = screen.getByRole<HTMLSelectElement>('combobox', { name: label });
  const { value } = within(select).getByRole<HTMLOptionElement>('option', { name: option });
  fireEvent.change(select, { target: { value } });
}

describe('FretboardExplorer', () => {
  it('shows the 6 strings, with string 1 on top, and all the frets', () => {
    renderExplorer();
    expect(screen.getAllByRole('rowheader').map((header) => header.textContent)).toEqual(
      [1, 2, 3, 4, 5, 6].map((string) => `Corda ${string}`),
    );
    expect(labelsOnString(6)).toHaveLength(23);
  });

  it('starts with the note names', () => {
    renderExplorer();
    expect(labelsOnString(6).slice(0, 13).join(' ')).toBe('E F F♯ G G♯ A A♯ B C C♯ D D♯ E');
    expect(labelsOnString(2).slice(0, 4).join(' ')).toBe('B C C♯ D');
  });

  it('tells which frets have a marker', () => {
    renderExplorer();
    const markers = screen.getAllByRole('columnheader', { name: /com marcação/ });
    expect(markers.map((header) => header.textContent.match(/\d+/)?.[0])).toEqual([
      '3',
      '5',
      '7',
      '9',
      '12',
      '15',
      '17',
      '19',
      '21',
    ]);
  });

  it('shows the degrees from the chosen root', () => {
    renderExplorer();
    fireEvent.click(screen.getByRole('radio', { name: 'Grau' }));
    expect(labelsOnString(5).slice(0, 4).join(' ')).toBe('6 ♭7 7 1');
    choose('Tônica', 'A');
    expect(labelsOnString(5).slice(0, 13).join(' ')).toBe('1 ♭2 2 ♭3 3 4 ♭5 5 ♭6 6 ♭7 7 1');
  });

  it('highlights the root on every string, and follows the choice', () => {
    renderExplorer();
    expect(fretsWith(ROOT_HINT, 5)).toEqual([3, 15]);
    choose('Tônica', 'A');
    expect(fretsWith(ROOT_HINT, 5)).toEqual([0, 12]);
    expect(fretsWith(ROOT_HINT, 6)).toEqual([5, 17]);
  });

  it('shows only the notes of the chosen scale, with the root apart', () => {
    renderExplorer();
    choose('Tônica', 'A');
    choose('Escala', 'Pentatônica menor');
    expect(labelsOnString(6).slice(0, 13)).toEqual([
      'E',
      '',
      '',
      'G',
      '',
      'A',
      '',
      '',
      'C',
      '',
      'D',
      '',
      'E',
    ]);
    expect(fretsWith(ROOT_HINT, 6)).toEqual([5, 17]);
    expect(fretsWith(SCALE_HINT, 6)).toEqual([0, 3, 8, 10, 12, 15, 20, 22]);
  });

  it('spells the notes as the scale asks', () => {
    renderExplorer();
    choose('Tônica', 'F');
    expect(labelsOnString(5)[1]).toBe('A♯');
    choose('Escala', 'Maior');
    expect(labelsOnString(5)[1]).toBe('B♭');
    choose('Tônica', 'F♯');
    expect(labelsOnString(6)[1]).toBe('E♯');
  });

  it('uses flats with a flat root even without a scale', () => {
    renderExplorer();
    choose('Tônica', 'B♭');
    expect(labelsOnString(5).slice(0, 5).join(' ')).toBe('A B♭ B C D♭');
  });

  it('follows the change of root and of scale, and goes back to all the notes', () => {
    renderExplorer();
    choose('Escala', 'Maior');
    const shown = () => labelsOnString(6).slice(0, 12).filter(Boolean).join(' ');
    expect(shown()).toBe('E F G A B C D');
    choose('Tônica', 'G');
    expect(shown()).toBe('E F♯ G A B C D');
    choose('Escala', 'Menor natural');
    expect(shown()).toBe('F G A B♭ C D E♭');
    choose('Escala', 'Todas as notas');
    expect(shown()).toBe('E F F♯ G G♯ A A♯ B C C♯ D D♯');
  });

  it('shows the degrees of the scale', () => {
    renderExplorer();
    choose('Tônica', 'A');
    choose('Escala', 'Blues');
    fireEvent.click(screen.getByRole('radio', { name: 'Grau' }));
    expect(labelsOnString(5).slice(0, 12).filter(Boolean).join(' ')).toBe('1 ♭3 4 ♭5 5 ♭7');
  });

  it('keeps the pattern of the scale without labels', () => {
    renderExplorer();
    choose('Escala', 'Maior');
    fireEvent.click(screen.getByRole('radio', { name: 'Nenhum' }));
    expect(labelsOnString(5).join('')).toBe('');
    expect(fretsWith(ROOT_HINT, 5)).toEqual([3, 15]);
    expect(fretsWith(SCALE_HINT, 5).slice(0, 4)).toEqual([0, 2, 5, 7]);
  });

  it('shows only box 1 of the minor pentatonic, with the root on string 6', () => {
    renderExplorer();
    choose('Tônica', 'A');
    choose('Escala', 'Pentatônica menor');
    fireEvent.click(screen.getByRole('radio', { name: 'Caixa 1' }));
    const shown = [6, 5, 4, 3, 2, 1].map((string) => labelsOnString(string).filter(Boolean));
    expect(shown.map((labels) => labels.join(' '))).toEqual([
      'A C',
      'D E',
      'G A',
      'C D',
      'E G',
      'A C',
    ]);
    expect(fretsWith(ROOT_HINT, 6)).toEqual([5]);
    expect(fretsWith(SCALE_HINT, 6)).toEqual([8]);
    expect(
      screen.getByText('Trastes 5 a 8. Mesma forma da pentatônica maior de C.'),
    ).toBeInTheDocument();
  });

  it('shows the same box as the relative major pentatonic, with another root', () => {
    renderExplorer();
    choose('Escala', 'Pentatônica maior');
    fireEvent.click(screen.getByRole('radio', { name: 'Caixa 1' }));
    expect(fretsWith(SCALE_HINT, 6)).toEqual([5]);
    expect(fretsWith(ROOT_HINT, 6)).toEqual([8]);
    expect(
      screen.getByText('Trastes 5 a 8. Mesma forma da pentatônica menor de A.'),
    ).toBeInTheDocument();
  });

  it('offers the box only with a pentatonic, and goes back to the whole neck', () => {
    renderExplorer();
    const boxOption = () => screen.queryByRole('radio', { name: 'Caixa 1' });
    expect(boxOption()).not.toBeInTheDocument();
    choose('Escala', 'Pentatônica maior');
    fireEvent.click(boxOption()!);
    choose('Escala', 'Maior');
    expect(boxOption()).not.toBeInTheDocument();
    expect(fretsWith(ROOT_HINT, 6)).toEqual([8, 20]);
    choose('Escala', 'Pentatônica maior');
    expect(boxOption()).toBeChecked();
    fireEvent.click(screen.getByRole('radio', { name: 'Braço todo' }));
    expect(fretsWith(ROOT_HINT, 6)).toEqual([8, 20]);
  });

  it('shows each of the five boxes of the pentatonic (US-304)', () => {
    renderExplorer();
    choose('Tônica', 'A');
    choose('Escala', 'Pentatônica menor');
    const boxes = ['Caixa 1', 'Caixa 2', 'Caixa 3', 'Caixa 4', 'Caixa 5'];
    for (const name of boxes) expect(screen.getByRole('radio', { name })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: 'Caixa 2' }));
    const shown = [6, 5, 4, 3, 2, 1].map((string) => labelsOnString(string).filter(Boolean));
    expect(shown.map((labels) => labels.join(' '))).toEqual([
      'C D',
      'E G',
      'A C',
      'D E',
      'G A',
      'C D',
    ]);
    expect(screen.getByText(/^Trastes 7 a 10\./)).toBeInTheDocument();
  });

  it('shows the CAGED forms of a major chord, up the neck (US-304)', () => {
    renderExplorer();
    fireEvent.click(screen.getByRole('radio', { name: 'Acorde' }));
    const forms = within(screen.getByRole('group', { name: 'Forma (CAGED)' }))
      .getAllByRole('radio')
      .map((radio) => radio.closest('label')!.textContent);
    expect(forms).toEqual(['Digitação', 'C', 'A', 'G', 'E', 'D']);
    fireEvent.click(screen.getByRole('radio', { name: 'E' }));
    expect(
      screen.getByText('Forma de E, trastes 8 a 10: a digitação aberta de E levada pelo braço.'),
    ).toBeInTheDocument();
    // The E form of C: a barre on the 8th fret, root on strings 6, 4 and 1.
    expect(fretsWith(ROOT_HINT, 6)).toEqual([8]);
    expect(fretsWith(ROOT_HINT, 4)).toEqual([10]);
    choose('Acorde', 'Com sétima (7)');
    expect(screen.queryByRole('group', { name: 'Forma (CAGED)' })).not.toBeInTheDocument();
  });

  it('shows the CAGED forms of a minor chord too (US-313)', () => {
    renderExplorer();
    fireEvent.click(screen.getByRole('radio', { name: 'Acorde' }));
    choose('Acorde', 'Menor');
    const forms = within(screen.getByRole('group', { name: 'Forma (CAGED)' }))
      .getAllByRole('radio')
      .map((radio) => radio.closest('label')!.textContent);
    expect(forms).toEqual(['Digitação', 'C', 'A', 'G', 'E', 'D']);
    fireEvent.click(screen.getByRole('radio', { name: 'A' }));
    expect(
      screen.getByText('Forma de A, trastes 3 a 5: a digitação aberta de Am levada pelo braço.'),
    ).toBeInTheDocument();
  });

  it('writes the notes in solfège on the neck, in the roots and in the box', () => {
    renderExplorer('solfege');
    expect(labelsOnString(6).slice(0, 5).join(' ')).toBe('Mi Fá Fá♯ Sol Sol♯');
    choose('Tônica', 'Si♭');
    choose('Escala', 'Pentatônica maior');
    fireEvent.click(screen.getByRole('radio', { name: 'Caixa 1' }));
    expect(labelsOnString(6).filter(Boolean).join(' ')).toBe('Sol Si♭');
    expect(screen.getByText(/pentatônica menor de Sol\.$/)).toBeInTheDocument();
  });

  it('keeps the degrees the same in solfège', () => {
    renderExplorer('solfege');
    fireEvent.click(screen.getByRole('radio', { name: 'Grau' }));
    expect(labelsOnString(5).slice(0, 4).join(' ')).toBe('6 ♭7 7 1');
  });

  it('hides the labels and brings them back', () => {
    renderExplorer();
    fireEvent.click(screen.getByRole('radio', { name: 'Nenhum' }));
    expect(labelsOnString(6).join('')).toBe('');
    expect(screen.getAllByRole('columnheader')).toHaveLength(23);
    fireEvent.click(screen.getByRole('radio', { name: 'Nome' }));
    expect(labelsOnString(6)[0]).toBe('E');
  });

  it.each([
    ['Violão de aço (afinação padrão)', 20, 8],
    ['Violão de nylon (afinação padrão)', 19, 4],
  ])('follows the change to %s', (name, frets, markers) => {
    renderExplorer();
    choose('Instrumento', name);
    expect(screen.getByRole('table', { name: `Braço: ${name}` })).toBeInTheDocument();
    expect(labelsOnString(1)).toHaveLength(frets + 1);
    expect(screen.getAllByRole('columnheader', { name: /com marcação/ })).toHaveLength(markers);
  });

  it('keeps the label choice when the instrument changes', () => {
    renderExplorer();
    fireEvent.click(screen.getByRole('radio', { name: 'Grau' }));
    choose('Instrumento', 'Violão de aço (afinação padrão)');
    expect(screen.getByRole('radio', { name: 'Grau' })).toBeChecked();
    expect(labelsOnString(6)[0]).toBe('3');
  });

  it('plays the note the user presses, in its own octave', () => {
    const { audio } = renderExplorer();
    fireEvent.click(noteButton(6, 5));
    fireEvent.click(noteButton(1, 5));
    fireEvent.click(noteButton(2, 0));
    expect(audio.playTogether.mock.calls.map(([pitches]) => names(pitches))).toEqual([
      'A2',
      'A4',
      'B3',
    ]);
  });

  it('plays the notes without labels too', () => {
    const { audio } = renderExplorer();
    choose('Escala', 'Maior');
    fireEvent.click(screen.getByRole('radio', { name: 'Nenhum' }));
    fireEvent.click(noteButton(5, 3));
    expect(names(audio.playTogether.mock.lastCall?.[0])).toBe('C3');
  });

  it('plays the chosen scale up and down, and the button stops it', async () => {
    const { audio } = renderExplorer();
    expect(screen.getByRole('button', { name: 'Ouvir a escala' })).toBeDisabled();
    choose('Tônica', 'A');
    choose('Escala', 'Pentatônica menor');
    fireEvent.click(screen.getByRole('button', { name: 'Ouvir a escala' }));
    expect(names(audio.playSequence.mock.lastCall?.[0])).toBe('A2 C3 D3 E3 G3 A3 G3 E3 D3 C3 A2');
    fireEvent.click(screen.getByRole('button', { name: 'Parar' }));
    expect(await screen.findByRole('button', { name: 'Ouvir a escala' })).toBeEnabled();
  });

  it('is ready to play again when the scale ends', async () => {
    const { endSequence } = renderExplorer();
    choose('Escala', 'Maior');
    fireEvent.click(screen.getByRole('button', { name: 'Ouvir a escala' }));
    act(endSequence);
    expect(await screen.findByRole('button', { name: 'Ouvir a escala' })).toBeEnabled();
  });

  it('plays the scale inside the box in view', () => {
    const { audio } = renderExplorer();
    choose('Tônica', 'G♭');
    choose('Escala', 'Pentatônica maior');
    const play = () => {
      fireEvent.click(screen.getByRole('button', { name: 'Ouvir a escala' }));
      return names(audio.playSequence.mock.lastCall?.[0]);
    };
    expect(play()).toMatch(/^Gb2 /);
    fireEvent.click(screen.getByRole('button', { name: 'Parar' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Caixa 1' }));
    // Frets 11 to 14: the Gb at fret 2 is out of the box.
    return screen.findByRole('button', { name: 'Ouvir a escala' }).then(() => {
      expect(play()).toMatch(/^Gb3 /);
    });
  });

  it('stops the scale when the neck changes', async () => {
    renderExplorer();
    choose('Escala', 'Maior');
    fireEvent.click(screen.getByRole('button', { name: 'Ouvir a escala' }));
    choose('Tônica', 'D');
    expect(await screen.findByRole('button', { name: 'Ouvir a escala' })).toBeEnabled();
  });

  it('changes the volume', () => {
    const { onVolumeChange } = renderExplorer();
    const volume = screen.getByRole('slider', { name: 'Volume' });
    expect(volume).toHaveValue('80');
    fireEvent.change(volume, { target: { value: '25' } });
    expect(onVolumeChange).toHaveBeenCalledWith(0.25);
  });

  it('walks between the notes with the arrow keys, with a single stop for Tab', () => {
    renderExplorer();
    choose('Tônica', 'A');
    choose('Escala', 'Pentatônica menor');
    const press = (key: string) => fireEvent.keyDown(document.activeElement!, { key });
    const tabStops = () =>
      within(screen.getByRole('table'))
        .getAllByRole('button')
        .filter((button) => button.tabIndex === 0);
    expect(tabStops()).toEqual([noteButton(1, 0)]);

    act(() => noteButton(6, 5).focus());
    expect(tabStops()).toEqual([noteButton(6, 5)]);
    press('ArrowRight');
    expect(noteButton(6, 8)).toHaveFocus();
    press('ArrowUp');
    expect(noteButton(5, 7)).toHaveFocus();
    press('ArrowLeft');
    expect(noteButton(5, 5)).toHaveFocus();
    press('ArrowDown');
    press('ArrowDown');
    expect(noteButton(6, 5)).toHaveFocus();
  });

  describe('a chord (US-303)', () => {
    function showChord(root: string, type: string) {
      fireEvent.click(screen.getByRole('radio', { name: 'Acorde' }));
      choose('Raiz', root);
      choose('Acorde', type);
    }

    it('shows the voicing, with open and muted strings', () => {
      renderExplorer();
      showChord('C', 'Maior');
      expect(labelsOnString(5).slice(0, 5)).toEqual(['', '', '', 'C', '']);
      expect(labelsOnString(1).slice(0, 2)).toEqual(['E', '']);
      expect(labelsOnString(6)[0]).toBe('×corda muda');
      expect(
        screen.getByText('Digitação de C. Cordas marcadas com × não são tocadas.'),
      ).toBeInTheDocument();
    });

    it('writes the degrees and the fingers', () => {
      renderExplorer();
      showChord('G', 'Com sétima (7)');
      fireEvent.click(screen.getByRole('radio', { name: 'Grau' }));
      expect(labelsOnString(1)[1]).toBe('♭7');
      fireEvent.click(screen.getByRole('radio', { name: 'Dedo' }));
      expect(labelsOnString(6)[3]).toBe('3');
      expect(labelsOnString(1)[1]).toBe('1');
    });

    it('plays the notes of the voicing together, from the thickest string', () => {
      const { audio } = renderExplorer();
      showChord('E', 'Menor');
      fireEvent.click(screen.getByRole('button', { name: 'Ouvir o acorde' }));
      expect(names(audio.playTogether.mock.lastCall?.[0])).toBe('E2 B2 E3 G3 B3 E4');
    });

    it('says so when there is no voicing for the chord', () => {
      renderExplorer('solfege');
      showChord('Dó♯', 'Menor com sétima (m7)');
      expect(
        screen.getByText('Ainda não há digitação de Dó♯m7 para este instrumento.'),
      ).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Ouvir o acorde' })).toBeDisabled();
    });

    it('offers the finger only for a chord, and goes back to names for a scale', () => {
      renderExplorer();
      expect(screen.queryByRole('radio', { name: 'Dedo' })).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole('radio', { name: 'Acorde' }));
      fireEvent.click(screen.getByRole('radio', { name: 'Dedo' }));
      fireEvent.click(screen.getByRole('radio', { name: 'Escala' }));
      expect(screen.getByRole('radio', { name: 'Nome' })).toBeChecked();
    });
  });

  describe('free notes (US-309)', () => {
    function showFree(notation: NotationStyle = 'letters') {
      const rendered = renderExplorer(notation);
      fireEvent.click(screen.getByRole('radio', { name: 'Livre' }));
      return rendered;
    }
    const press = (string: number, fret: number) => fireEvent.click(noteButton(string, fret));
    const pressed = () => screen.queryAllByRole('button', { pressed: true });
    const button = (name: string) => screen.getByRole('button', { name });

    it('names every note, marks none and asks for no root, scale or labels', () => {
      showFree();
      expect(labelsOnString(6).slice(0, 5).join(' ')).toBe('E F F♯ G G♯');
      expect(pressed()).toEqual([]);
      // The instrument, and the figure of the next step of a sequence.
      expect(screen.getAllByRole('combobox').map(({ id }) => id.split('-').at(-1))).toEqual([
        'instrument',
        'figure',
      ]);
      expect(screen.queryByRole('radio', { name: 'Grau' })).not.toBeInTheDocument();
      for (const name of ['Ouvir juntas', 'Uma por uma', 'Limpar']) {
        expect(button(name)).toBeDisabled();
      }
    });

    it('marks and sounds a D5, and plays it together or one by one', () => {
      const { audio } = showFree();
      press(5, 5);
      press(4, 7);
      expect(audio.playTogether.mock.calls.map(([pitches]) => names(pitches))).toEqual([
        'D3',
        'A3',
      ]);
      expect(pressed()).toEqual([noteButton(4, 7), noteButton(5, 5)]);
      expect(screen.getByText('Marcadas, em ordem: D, A.')).toBeInTheDocument();
      fireEvent.click(button('Ouvir juntas'));
      expect(names(audio.playTogether.mock.lastCall?.[0])).toBe('D3 A3');
      fireEvent.click(button('Uma por uma'));
      expect(names(audio.playSequence.mock.lastCall?.[0])).toBe('D3 A3');
    });

    it('plays one by one in the order of the marks, not of the neck', async () => {
      const { audio } = showFree();
      press(1, 0);
      press(6, 0);
      press(3, 2);
      fireEvent.click(button('Uma por uma'));
      expect(names(audio.playSequence.mock.lastCall?.[0])).toBe('E4 E2 A3');
      fireEvent.click(button('Parar'));
      expect(await screen.findByRole('button', { name: 'Uma por uma' })).toBeEnabled();
    });

    it('unmarks in silence, one by one or all at once', () => {
      const { audio } = showFree();
      press(5, 5);
      press(4, 7);
      audio.playTogether.mockClear();
      press(5, 5);
      expect(audio.playTogether).not.toHaveBeenCalled();
      expect(pressed()).toEqual([noteButton(4, 7)]);
      fireEvent.click(button('Limpar'));
      expect(pressed()).toEqual([]);
      expect(button('Ouvir juntas')).toBeDisabled();
    });

    it('allows two notes on a string, and says that the instrument does not', () => {
      const { audio } = showFree();
      press(5, 5);
      expect(screen.queryByText(/mesma corda/)).not.toBeInTheDocument();
      press(5, 7);
      expect(screen.getByText(/mesma corda/)).toBeInTheDocument();
      fireEvent.click(button('Ouvir juntas'));
      expect(names(audio.playTogether.mock.lastCall?.[0])).toBe('D3 E3');
    });

    it('follows the notation', () => {
      showFree('solfege');
      press(5, 5);
      expect(labelsOnString(5)[5]).toBe('Ré');
      expect(screen.getByText('Marcadas, em ordem: Ré.')).toBeInTheDocument();
    });

    it('keeps the marks while the user looks at something else', () => {
      showFree();
      press(5, 5);
      press(1, 22);
      fireEvent.click(screen.getByRole('radio', { name: 'Acorde' }));
      expect(pressed()).toEqual([]);
      fireEvent.click(screen.getByRole('radio', { name: 'Livre' }));
      expect(pressed()).toHaveLength(2);
      // The neck of the nylon guitar ends before fret 22.
      choose('Instrumento', 'Violão de nylon (afinação padrão)');
      expect(pressed()).toEqual([noteButton(5, 5)]);
      expect(screen.getByText('Marcadas, em ordem: D.')).toBeInTheDocument();
      choose('Instrumento', 'Guitarra 6 cordas (afinação padrão)');
      expect(pressed()).toHaveLength(2);
    });
  });

  it('fails clearly when the initial instrument does not exist', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() =>
      render(
        <FretboardExplorer
          volume={0.8}
          onVolumeChange={vi.fn()}
          instruments={[]}
          voicings={[]}
          initialInstrumentId="lute"
          notation="letters"
          audio={fakeAudio().audio}
          library={library}
          createScore={fakeScore().createScore}
          theme="measure"
        />,
      ),
    ).toThrow('Unknown instrument: "lute"');
    vi.restoreAllMocks();
  });
});

describe('a sequence (US-310)', () => {
  function showFree(notation: NotationStyle = 'letters') {
    const rendered = renderExplorer(notation);
    fireEvent.click(screen.getByRole('radio', { name: 'Livre' }));
    return rendered;
  }
  const press = (string: number, fret: number) => fireEvent.click(noteButton(string, fret));
  const pressed = () => screen.queryAllByRole('button', { pressed: true });
  const button = (name: string) => screen.getByRole('button', { name });
  const steps = () =>
    within(
      screen.queryByRole('list', { name: 'Passos da sequência' }) ?? document.createElement('ol'),
    )
      .queryAllByRole('listitem')
      .map((item) => item.textContent.replace(/(Editar|Duplicar|Apagar|↑|↓)/g, '').trim());

  /** D5 for a quarter, E5 for an eighth, then a half rest. */
  function powerChords() {
    press(5, 5);
    press(4, 7);
    fireEvent.click(button('Acrescentar passo'));
    choose('Figura do passo', 'colcheia');
    press(5, 7);
    press(4, 9);
    fireEvent.click(button('Acrescentar passo'));
    choose('Figura do passo', 'mínima');
    fireEvent.click(button('Acrescentar pausa'));
  }

  it('puts the marked notes in a step with its figure, and a rest when nothing is marked', () => {
    showFree();
    expect(screen.getByText('Ainda não há passos.')).toBeInTheDocument();
    expect(button('Tocar a sequência')).toBeDisabled();
    powerChords();
    expect(steps()).toEqual(['1D + A · semínima', '2E + B · colcheia', '3Pausa · mínima']);
    // The neck is free again for the next step.
    expect(pressed()).toEqual([]);
  });

  it('mixes steps of one and of three notes', () => {
    showFree();
    press(3, 0);
    fireEvent.click(button('Acrescentar passo'));
    press(5, 3);
    press(4, 2);
    press(3, 0);
    fireEvent.click(button('Acrescentar passo'));
    expect(steps()).toEqual(['1G · semínima', '2C + E + G · semínima']);
  });

  it('follows the notation', () => {
    showFree('solfege');
    press(5, 5);
    fireEvent.click(button('Acrescentar passo'));
    expect(steps()).toEqual(['1Ré · semínima']);
  });

  it('edits a step on the neck, and saves it in its place', () => {
    showFree();
    powerChords();
    fireEvent.click(button('Editar o passo 2'));
    expect(pressed()).toEqual([noteButton(4, 9), noteButton(5, 7)]);
    expect(screen.getByRole('combobox', { name: 'Figura do passo' })).toHaveValue('eighth');
    press(4, 9);
    choose('Figura do passo', 'semibreve');
    fireEvent.click(button('Salvar o passo 2'));
    expect(steps()).toEqual(['1D + A · semínima', '2E · semibreve', '3Pausa · mínima']);
    expect(pressed()).toEqual([]);
    expect(screen.getByRole('button', { name: 'Acrescentar pausa' })).toBeInTheDocument();
  });

  it('leaves a step as it was when the edit is cancelled', () => {
    showFree();
    powerChords();
    fireEvent.click(button('Editar o passo 1'));
    press(5, 5);
    fireEvent.click(button('Cancelar'));
    expect(steps()[0]).toBe('1D + A · semínima');
    expect(pressed()).toEqual([]);
  });

  it('moves, duplicates and removes steps', () => {
    showFree();
    powerChords();
    expect(button('Subir o passo 1')).toBeDisabled();
    expect(button('Descer o passo 3')).toBeDisabled();
    fireEvent.click(button('Descer o passo 1'));
    expect(steps()).toEqual(['1E + B · colcheia', '2D + A · semínima', '3Pausa · mínima']);
    fireEvent.click(button('Subir o passo 3'));
    expect(steps()).toEqual(['1E + B · colcheia', '2Pausa · mínima', '3D + A · semínima']);
    fireEvent.click(button('Duplicar o passo 1'));
    expect(steps().slice(0, 2)).toEqual(['1E + B · colcheia', '2E + B · colcheia']);
    fireEvent.click(button('Apagar o passo 3'));
    expect(steps()).toEqual(['1E + B · colcheia', '2E + B · colcheia', '3D + A · semínima']);
  });

  it('plays the steps at the tempo chosen, the rest silent', () => {
    const { audio } = showFree();
    powerChords();
    const tempo = screen.getByRole('spinbutton', { name: 'Andamento (BPM)' });
    fireEvent.change(tempo, { target: { value: '120' } });
    fireEvent.click(button('Tocar a sequência'));
    const [timed, options] = audio.playSteps.mock.lastCall!;
    expect(timed.map(({ pitches }) => names(pitches))).toEqual(['D3 A3', 'E3 B3', '']);
    expect(timed.map(({ seconds }) => seconds)).toEqual([0.5, 0.25, 1]);
    expect(options).toMatchObject({ loop: false, metronome: undefined });
  });

  it('plays again and again, with the metronome at the same tempo', () => {
    const { audio } = showFree();
    powerChords();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Repetir' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Com metrônomo' }));
    fireEvent.click(button('Tocar a sequência'));
    expect(audio.playSteps.mock.lastCall![1]).toMatchObject({
      loop: true,
      metronome: { bpm: 80, timeSignature: '4/4', subdivision: 1 },
    });
  });

  it('keeps a tempo while the user types, and only takes one within the metronome', () => {
    const { audio } = showFree();
    powerChords();
    const tempo = screen.getByRole('spinbutton', { name: 'Andamento (BPM)' });
    fireEvent.change(tempo, { target: { value: '1' } });
    expect(tempo).toHaveValue(1);
    fireEvent.blur(tempo);
    expect(tempo).toHaveValue(80);
    fireEvent.change(tempo, { target: { value: '400' } });
    fireEvent.click(button('Tocar a sequência'));
    expect(audio.playSteps.mock.lastCall![0][0]!.seconds).toBe(0.75);
  });

  it('shows the step that sounds on the neck and in the list, and stops', async () => {
    const { reachStep } = showFree();
    powerChords();
    press(1, 0); // a mark for the next step waits while the sequence plays
    fireEvent.click(button('Tocar a sequência'));
    for (const choice of ['Andamento (BPM)', 'Repetir', 'Com metrônomo']) {
      expect(screen.getByLabelText(choice)).toBeDisabled();
    }
    expect(pressed()).toEqual([noteButton(4, 7), noteButton(5, 5)]);
    act(() => reachStep(1));
    expect(pressed()).toEqual([noteButton(4, 9), noteButton(5, 7)]);
    const current = screen.getAllByRole('listitem').filter((item) => item.ariaCurrent === 'step');
    expect(current.map((item) => item.textContent.slice(0, 1))).toEqual(['2']);
    act(() => reachStep(2));
    expect(pressed()).toEqual([]);
    fireEvent.click(button('Parar'));
    expect(await screen.findByRole('button', { name: 'Tocar a sequência' })).toBeEnabled();
    expect(pressed()).toEqual([noteButton(1, 0)]);
  });

  it('is ready to play again when the sequence ends', async () => {
    const { endSteps } = showFree();
    powerChords();
    fireEvent.click(button('Tocar a sequência'));
    act(() => endSteps());
    expect(await screen.findByRole('button', { name: 'Tocar a sequência' })).toBeEnabled();
  });

  it('stops what plays when a step changes', () => {
    const { audio } = showFree();
    powerChords();
    fireEvent.click(button('Tocar a sequência'));
    audio.stop.mockClear();
    fireEvent.click(button('Apagar o passo 3'));
    expect(audio.stop).toHaveBeenCalled();
  });

  it('keeps the steps while the user looks at a scale or a chord', () => {
    showFree();
    powerChords();
    fireEvent.click(screen.getByRole('radio', { name: 'Escala' }));
    expect(screen.queryByRole('list', { name: 'Passos da sequência' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: 'Livre' }));
    expect(steps()).toHaveLength(3);
  });
});

describe('a sequence as tablature (US-701)', () => {
  function showFree() {
    const rendered = renderExplorer();
    fireEvent.click(screen.getByRole('radio', { name: 'Livre' }));
    return rendered;
  }
  const press = (string: number, fret: number) => fireEvent.click(noteButton(string, fret));
  const button = (name: string) => screen.getByRole('button', { name });
  /** The figures of each bar, as the core wrote them, with the step they belong to. */
  const bars = (score: TablatureScore | undefined) =>
    score?.bars.map((bar) => bar.map((w) => `${w.step ?? '-'}:${w.value}`).join(' '));

  it('shows no tablature before the first step', () => {
    showFree();
    expect(screen.queryByRole('heading', { name: 'Pauta e tablatura' })).not.toBeInTheDocument();
  });

  it('shows the steps in bars, on the chosen instrument', async () => {
    const { score } = showFree();
    press(5, 5);
    press(4, 7);
    fireEvent.click(button('Acrescentar passo'));
    choose('Figura do passo', 'mínima');
    fireEvent.click(button('Acrescentar pausa'));
    expect(screen.getByRole('heading', { name: 'Pauta e tablatura' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Pauta e tablatura da sequência' })).toBeInTheDocument();
    await waitFor(() => expect(bars(score.shown.at(-1))).toEqual(['0:quarter 1:half -:quarter']));
    expect(score.shown.at(-1)!.instrument.id).toBe('guitar-6-standard');
    expect(score.shown.at(-1)!.bars[0]![0]!.notes).toEqual([
      { string: 5, fret: 5 },
      { string: 4, fret: 7 },
    ]);
  });

  it('changes with the steps', async () => {
    const { score } = showFree();
    press(1, 0);
    fireEvent.click(button('Acrescentar passo'));
    choose('Figura do passo', 'semibreve');
    press(1, 3);
    fireEvent.click(button('Acrescentar passo'));
    await waitFor(() =>
      expect(bars(score.shown.at(-1))).toEqual([
        '0:quarter 1:half 1:quarter',
        '1:quarter -:half -:quarter',
      ]),
    );
    fireEvent.click(button('Apagar o passo 1'));
    await waitFor(() => expect(bars(score.shown.at(-1))).toEqual(['0:whole']));
  });

  it('marks the step that sounds, and clears the mark at the end', async () => {
    const { score, reachStep, endSteps } = showFree();
    press(1, 0);
    fireEvent.click(button('Acrescentar passo'));
    press(1, 3);
    fireEvent.click(button('Acrescentar passo'));
    await waitFor(() => expect(score.shown).not.toHaveLength(0));
    fireEvent.click(button('Tocar a sequência'));
    act(() => reachStep(1));
    await waitFor(() => expect(score.highlighted.at(-1)).toBe(1));
    act(() => endSteps());
    await waitFor(() => expect(score.highlighted.at(-1)).toBeUndefined());
  });
});
