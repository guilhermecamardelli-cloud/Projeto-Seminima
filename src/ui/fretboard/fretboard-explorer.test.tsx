import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { NotationStyle } from '../../core/notation/index.ts';
import { loadInstruments } from '../../lessons/instruments.ts';
import { FretboardExplorer } from './fretboard-explorer.tsx';

/** Added for screen readers. */
const ROOT_HINT = ' (Tônica)';
const SCALE_HINT = ' (na escala)';

function renderExplorer(notation: NotationStyle = 'letters') {
  render(
    <FretboardExplorer
      instruments={loadInstruments()}
      initialInstrumentId="guitar-6-standard"
      notation={notation}
    />,
  );
}

/** What is written on one string, from the open string up. */
function labelsOnString(string: number): string[] {
  const row = screen.getByRole('rowheader', { name: `Corda ${string}` }).closest('tr')!;
  return within(row)
    .getAllByRole('cell')
    .map((cell) => cell.textContent.replace(ROOT_HINT, '').replace(SCALE_HINT, ''));
}

/** Frets of one string announced with the hint. */
function fretsWith(hint: string, string: number): number[] {
  const row = screen.getByRole('rowheader', { name: `Corda ${string}` }).closest('tr')!;
  return within(row)
    .getAllByRole('cell')
    .flatMap((cell, fret) => (cell.textContent.endsWith(hint) ? [fret] : []));
}

function choose(label: string, option: string) {
  const select = screen.getByLabelText<HTMLSelectElement>(label);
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

  it('fails clearly when the initial instrument does not exist', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() =>
      render(<FretboardExplorer instruments={[]} initialInstrumentId="lute" notation="letters" />),
    ).toThrow('Unknown instrument: "lute"');
    vi.restoreAllMocks();
  });
});
