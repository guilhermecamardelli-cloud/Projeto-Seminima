import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { AudioEngine } from '../../audio/index.ts';
import type { NotationStyle } from '../../core/notation/index.ts';
import { parseNote, pitchToString } from '../../core/pitch/index.ts';
import { loadInstruments } from '../../lessons/instruments.ts';
import { parseLessonText } from '../../lessons/lesson-text.ts';
import type { Curriculum, Lesson } from '../../lessons/lessons.ts';
import { loadVoicings } from '../../lessons/voicings.ts';
import { LessonsView } from './lessons-view.tsx';

const instruments = loadInstruments();
const guitar = instruments.find(({ id }) => id === 'guitar-6-standard')!;

function lesson(id: string, order: number, more: Partial<Lesson> = {}): Lesson {
  return {
    id,
    order,
    level: 'beginner',
    module: 1,
    title: `Lição ${order}`,
    goal: `Objetivo ${order}`,
    prerequisites: [],
    exercises: [],
    text: [],
    ...more,
  };
}

const curriculum: Curriculum = {
  modules: [
    { level: 'beginner', number: 1, title: 'Som e notas' },
    { level: 'beginner', number: 3, title: 'Escalas' },
    { level: 'beginner', number: 9, title: 'Sem lições' },
  ],
  lessons: [
    lesson('notes', 1, {
      text: parseLessonText(
        'A nota **{note:C#}** e o acorde {chord:A:m7}.\n\n## Lista\n- um\n1. dois',
      ),
      visualization: { type: 'notes', notes: 'natural', strings: [6], maxFret: 5 },
      exercises: [
        {
          title: 'Achar na corda 6',
          type: 'find-note',
          params: { strings: [6], notes: 'natural' },
        },
      ],
    }),
    lesson('scale', 2, {
      module: 3,
      prerequisites: ['notes'],
      visualization: {
        type: 'scale',
        root: parseNote('G'),
        scale: 'major-pentatonic',
        labels: 'name',
      },
    }),
    lesson('chord', 3, {
      module: 3,
      visualization: {
        type: 'chords',
        chords: [{ root: parseNote('C'), chord: 'major' }],
        labels: 'name',
      },
    }),
    lesson('missing-chord', 4, {
      module: 3,
      visualization: {
        type: 'chords',
        chords: [{ root: parseNote('F#'), chord: 'm7b5' }],
        labels: 'name',
      },
    }),
    lesson('degrees-position', 5, {
      module: 3,
      visualization: {
        type: 'scale',
        root: parseNote('G'),
        scale: 'major',
        labels: 'degree',
        frets: [2, 5],
      },
    }),
    lesson('box', 6, {
      module: 3,
      visualization: {
        type: 'scale',
        root: parseNote('A'),
        scale: 'minor-pentatonic',
        labels: 'name',
        box: true,
      },
    }),
    lesson('intervals', 7, {
      module: 3,
      visualization: {
        type: 'intervals',
        root: { string: 5, fret: 3 },
        intervals: ['m3', 'P5', 'P8'],
        labels: 'degree',
      },
    }),
    lesson('no-fit', 8, {
      module: 3,
      visualization: {
        type: 'intervals',
        root: { string: 1, fret: 3 },
        intervals: ['P5'],
        labels: 'degree',
      },
    }),
    lesson('two-chords', 9, {
      module: 3,
      visualization: {
        type: 'chords',
        chords: [
          { root: parseNote('A'), chord: 'major' },
          { root: parseNote('F'), chord: 'major' },
          { root: parseNote('F#'), chord: 'm7b5' },
        ],
        labels: 'finger',
      },
    }),
    lesson('progression', 10, {
      module: 3,
      visualization: { type: 'progression', tonic: parseNote('G') },
    }),
    lesson('chord-degrees', 11, {
      module: 3,
      visualization: {
        type: 'chords',
        chords: [
          { root: parseNote('A'), chord: 'major' },
          { root: parseNote('A'), chord: 'minor' },
        ],
        labels: 'degree',
      },
    }),
  ],
};

function renderLessons(
  notation: NotationStyle = 'letters',
  completed = new Set<string>(),
  standInFor?: string,
) {
  const audio = {
    playTogether: vi.fn<AudioEngine['playTogether']>(),
    playSequence: vi.fn<AudioEngine['playSequence']>(() => Promise.resolve()),
    stop: vi.fn(),
    startMetronome: vi.fn(),
    stopMetronome: vi.fn(),
    metronomeBeat: vi.fn<AudioEngine['metronomeBeat']>(() => undefined),
    holdNote: vi.fn<AudioEngine['holdNote']>(),
    playSteps: vi.fn<AudioEngine['playSteps']>(() => Promise.resolve(true)),
    playMeasures: vi.fn<AudioEngine['playMeasures']>(() => Promise.resolve(true)),
    setVolume: vi.fn(),
  };
  const onComplete = vi.fn<(id: string) => void>();
  render(
    <LessonsView
      onAnswer={vi.fn()}
      bestBpm={{}}
      onGoodRound={vi.fn()}
      curriculum={curriculum}
      completed={completed}
      onComplete={onComplete}
      instrument={guitar}
      voicings={loadVoicings(instruments)}
      notation={notation}
      audio={audio}
      random={() => 0}
      standInFor={standInFor}
    />,
  );
  return { audio, onComplete };
}

const open = (title: string) => fireEvent.click(screen.getByRole('button', { name: title }));
const neckMarks = () =>
  within(screen.getByRole('region', { name: /Braço/ }))
    .getAllByRole('button')
    .map((button) => button.textContent.replace(/\(.*\)/, '').trim());

describe('LessonsView', () => {
  it('says when the lessons show on the guitar in place of the instrument chosen (US-205)', () => {
    renderLessons('letters', new Set(), 'Baixo 4 cordas (afinação padrão)');
    expect(screen.getByRole('note')).toHaveTextContent(
      'Com Baixo 4 cordas (afinação padrão) escolhido, elas aparecem na Guitarra 6 cordas',
    );
  });

  it('says nothing about the instrument when the lessons show on it', () => {
    renderLessons();
    expect(screen.queryByRole('note')).not.toBeInTheDocument();
  });

  it('lists the lessons by level and module, with the concluded ones marked', () => {
    renderLessons('letters', new Set(['scale']));
    const level = screen.getByRole('region', { name: 'Iniciante' });
    expect(within(level).getByRole('heading', { name: 'Módulo 1 — Som e notas' })).toBeVisible();
    expect(within(level).getByRole('heading', { name: 'Módulo 3 — Escalas' })).toBeVisible();
    expect(screen.queryByText(/Sem lições/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Lição 2.*concluída/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Lição 1' })).toBeInTheDocument();
  });

  it('says so when there are no lessons', () => {
    render(
      <LessonsView
        onAnswer={vi.fn()}
        bestBpm={{}}
        onGoodRound={vi.fn()}
        curriculum={{ modules: [], lessons: [] }}
        completed={new Set()}
        onComplete={vi.fn()}
        instrument={guitar}
        voicings={[]}
        notation="letters"
        audio={{} as AudioEngine}
      />,
    );
    expect(screen.getByText('Ainda não há lições.')).toBeInTheDocument();
  });

  it('shows the text with notes and chords in the chosen notation', () => {
    renderLessons('solfege');
    open('Lição 1');
    expect(screen.getByRole('heading', { name: 'Lição 1' })).toBeInTheDocument();
    expect(screen.getByText('Objetivo: Objetivo 1')).toBeInTheDocument();
    expect(screen.getByText('Dó♯')).toBeInTheDocument();
    expect(screen.getByText('Lám7')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Lista' })).toBeInTheDocument();
    expect(screen.getAllByRole('list')).toHaveLength(3); // two in the text, one of exercises
  });

  it('shows some notes on the neck, with their names', () => {
    renderLessons();
    open('Lição 1');
    expect(neckMarks()).toEqual(['E', 'F', 'G', 'A']);
    expect(screen.queryByRole('button', { name: /Ouvir/ })).not.toBeInTheDocument();
  });

  it('shows a scale on the neck, the root marked, and plays it', () => {
    const { audio } = renderLessons();
    open('Lição 2');
    expect(new Set(neckMarks())).toEqual(new Set(['G', 'A', 'B', 'D', 'E']));
    fireEvent.click(screen.getByRole('button', { name: 'Ouvir a escala' }));
    expect(pitchToString(audio.playSequence.mock.lastCall![0][0]!)).toBe('G2');
  });

  it('shows the voicing of a chord, and plays it all at once', () => {
    const { audio } = renderLessons();
    open('Lição 3');
    expect(neckMarks()).toEqual(['E', 'C', 'G', 'E', 'C']);
    fireEvent.click(screen.getByRole('button', { name: 'Ouvir o acorde' }));
    expect(audio.playTogether.mock.lastCall![0]).toHaveLength(5);
  });

  it('says when the instrument has no voicing of the chord', () => {
    renderLessons();
    open('Lição 4');
    expect(
      screen.getByText('Ainda não há digitação de F♯m7(♭5) para este instrumento.'),
    ).toBeInTheDocument();
  });

  it('has nothing to choose when there is only one chord', () => {
    renderLessons();
    open('Lição 3');
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
  });

  it('switches between chords, with the fingers, and plays the one chosen', () => {
    const { audio } = renderLessons();
    open('Lição 9');
    expect(screen.getByRole('radio', { name: 'A' })).toBeChecked();
    expect(neckMarks()).toEqual(['', '3', '2', '1', '']); // the open strings have no finger
    expect(audio.playTogether).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('radio', { name: 'F' }));
    expect(neckMarks()).toEqual(['1', '1', '2', '4', '3', '1']);
    expect(audio.playTogether.mock.lastCall![0]).toHaveLength(6);
  });

  it('keeps the other chords at hand when one has no voicing, and silences the last one', () => {
    const { audio } = renderLessons();
    open('Lição 9');
    fireEvent.click(screen.getByRole('radio', { name: 'F♯m7(♭5)' }));
    expect(screen.getByText(/Ainda não há digitação de F♯m7/)).toBeInTheDocument();
    expect(audio.stop).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('radio', { name: 'A' }));
    expect(neckMarks()).toHaveLength(5);
  });

  it('shows the I, IV and V of a key, in the chosen notation', () => {
    renderLessons('solfege');
    open('Lição 10');
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    fireEvent.click(screen.getByRole('radio', { name: 'IV: Dó' }));
    expect(neckMarks()).toEqual(['Mi', 'Dó', 'Sol', 'Mi', 'Dó']);
    expect(screen.getByRole('radio', { name: 'V: Ré' })).not.toBeChecked();
  });

  it('starts from the first chord in the next lesson', () => {
    renderLessons();
    open('Lição 10');
    fireEvent.click(screen.getByRole('radio', { name: 'V: D' }));
    open('Próxima: Lição 11');
    expect(screen.getByRole('radio', { name: 'A' })).toBeChecked();
    expect(neckMarks()).toEqual(['5', '3', '1', '5', '1']);
    fireEvent.click(screen.getByRole('radio', { name: 'Am' }));
    expect(neckMarks()).toEqual(['5', '♭3', '1', '5', '1']);
  });

  it('shows a scale in one position, with its degrees, and plays it from there', () => {
    const { audio } = renderLessons();
    open('Lição 5');
    expect(new Set(neckMarks())).toEqual(new Set(['1', '2', '3', '4', '5', '6', '7']));
    const marked = screen
      .getByRole('region', { name: /Braço/ })
      .querySelectorAll('tbody td button');
    expect(marked.length).toBeLessThan(20);
    fireEvent.click(screen.getByRole('button', { name: 'Ouvir a escala' }));
    expect(pitchToString(audio.playSequence.mock.lastCall![0][0]!)).toBe('G2');
  });

  it('shows box 1 of the pentatonic only', () => {
    renderLessons();
    open('Lição 6');
    expect(neckMarks()).toHaveLength(12);
  });

  it('shows the shape of intervals from a root, with their degrees', () => {
    renderLessons();
    open('Lição 7');
    // String by string, from the thinnest: the octave, the fifth, then the root and its ♭3.
    expect(neckMarks()).toEqual(['8', '5', '1', '♭3']);
  });

  it('says when a drawing does not fit on the neck', () => {
    renderLessons();
    open('Lição 8');
    expect(
      screen.getByText('Este desenho não cabe no braço deste instrumento.'),
    ).toBeInTheDocument();
  });

  it('suggests the lessons before, without locking this one', () => {
    renderLessons();
    open('Lição 2');
    expect(screen.getByText('Antes desta, sugerimos: Lição 1.')).toBeInTheDocument();
  });

  it('opens an exercise of the lesson and comes back', () => {
    renderLessons();
    open('Lição 1');
    open('Achar na corda 6');
    expect(screen.getByRole('heading', { name: 'Achar na corda 6' })).toBeInTheDocument();
    open('Voltar à lição');
    expect(screen.getByRole('heading', { name: 'Lição 1' })).toBeInTheDocument();
  });

  it('concludes a lesson, goes to the next and back to the list', () => {
    const { onComplete } = renderLessons();
    open('Lição 1');
    open('Concluir lição');
    expect(onComplete).toHaveBeenCalledWith('notes');
    open('Próxima: Lição 2');
    expect(screen.getByRole('heading', { name: 'Lição 2' })).toBeInTheDocument();
    open('Voltar às lições');
    expect(screen.getByRole('heading', { name: 'Lições' })).toBeInTheDocument();
  });

  it('says a lesson is concluded instead of offering to conclude it again', () => {
    renderLessons('letters', new Set(['notes']));
    fireEvent.click(screen.getByRole('button', { name: /Lição 1.*concluída/ }));
    expect(screen.getByText('Lição concluída ✓')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Concluir lição' })).not.toBeInTheDocument();
  });
});
