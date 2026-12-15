import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { AudioEngine } from '../audio/index.ts';
import { APP_NAME } from '../config/app.ts';
import { APP_VERSION } from '../config/version.ts';
import { loadInstruments } from '../lessons/instruments.ts';
import { loadCurriculum } from '../lessons/lessons.ts';
import { loadPracticeExercises } from '../lessons/practice.ts';
import { loadTechniques } from '../lessons/techniques.ts';
import { StorageError, type KeyValueStore } from '../platform/index.ts';
import {
  createInMemoryFiles,
  createInMemoryMicrophone,
  createInMemoryPlatform,
} from '../platform/memory/index.ts';
import {
  createProgressRepository,
  EMPTY_PROGRESS,
  readSequences,
  startProgress,
  type ProgressStart,
} from '../progress/index.ts';
import { App } from './app.tsx';
import type { CreateFileScoreRenderer, CreateScoreRenderer } from './score/score-renderer.ts';

const setVolume = vi.fn<AudioEngine['setVolume']>();
const audio: AudioEngine = {
  playTogether: vi.fn(),
  playSequence: vi.fn(() => Promise.resolve()),
  stop: vi.fn(),
  startMetronome: vi.fn(),
  stopMetronome: vi.fn(),
  metronomeBeat: vi.fn<AudioEngine['metronomeBeat']>(() => undefined),
  holdNote: vi.fn<AudioEngine['holdNote']>(),
  playSteps: vi.fn<AudioEngine['playSteps']>(() => Promise.resolve(true)),
  playMeasures: vi.fn<AudioEngine['playMeasures']>(() => Promise.resolve(true)),
  setVolume,
};

/** Tablature needs a real browser: the tests only check what reaches the renderer. */
const createScore: CreateScoreRenderer = () =>
  Promise.resolve({ show: () => Promise.resolve(), highlight: () => {}, destroy: () => {} });

const createFileScore: CreateFileScoreRenderer = () =>
  Promise.resolve({
    load: () => Promise.resolve({ title: '', tracks: [] }),
    showTrack: () => Promise.resolve(),
    destroy: () => {},
  });

function renderApp(
  repository = createProgressRepository(createInMemoryPlatform().storage),
  start: ProgressStart = { progress: EMPTY_PROGRESS },
) {
  return render(
    <App
      instruments={loadInstruments()}
      voicings={[]}
      practice={loadPracticeExercises()}
      techniques={loadTechniques()}
      curriculum={loadCurriculum()}
      audio={audio}
      createScore={createScore}
      createFileScore={createFileScore}
      files={createInMemoryFiles([])}
      microphone={createInMemoryMicrophone(() => 0)}
      repository={repository}
      start={start}
    />,
  );
}

describe('App', () => {
  it('shows the app name as the main heading', () => {
    renderApp();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(APP_NAME);
  });

  it('shows the version of the build in the footer (US-1003)', () => {
    renderApp();
    expect(APP_VERSION).toMatch(/^([0-9a-f]{7}|dev)$/);
    expect(screen.getByRole('contentinfo')).toHaveTextContent(
      `Em construção. · versão ${APP_VERSION}`,
    );
  });

  it('keeps the free notes when the area or the look changes (US-309)', () => {
    renderApp();
    const marks = () => screen.queryAllByRole('button', { pressed: true });
    fireEvent.click(screen.getByRole('radio', { name: 'Livre' }));
    fireEvent.click(screen.getAllByRole('button', { pressed: false })[5]!);
    expect(marks()).toHaveLength(1);
    fireEvent.click(screen.getByRole('switch', { name: 'Visual Madeira' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Lições' }));
    expect(marks()).toHaveLength(0);
    fireEvent.click(screen.getByRole('tab', { name: 'Explorar' }));
    expect(marks()).toHaveLength(1);
  });

  it('shows the tagline from the strings file', () => {
    renderApp();
    expect(
      screen.getByText('Teoria musical aplicada ao braço do instrumento.'),
    ).toBeInTheDocument();
  });

  it('opens on the guitar', () => {
    renderApp();
    expect(screen.getByRole('table', { name: /Guitarra/ })).toBeInTheDocument();
  });

  it('starts in the Compasso look and the switch changes to Madeira and back', () => {
    const { container } = renderApp();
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
    renderApp();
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
    renderApp();
    fireEvent.click(screen.getByRole('radio', { name: 'Grau' }));
    fireEvent.click(screen.getByRole('switch', { name: 'Visual Madeira' }));
    expect(screen.getByRole('radio', { name: 'Grau' })).toBeChecked();
  });

  it('has the Explore and Practice tabs, and each one keeps its choices', () => {
    renderApp();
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
    renderApp();
    const select = screen.getByRole('combobox', { name: 'Instrumento' });
    fireEvent.change(select, { target: { value: 'classical-nylon-standard' } });
    fireEvent.click(screen.getByRole('tab', { name: 'Praticar' }));
    fireEvent.click(screen.getByRole('button', { name: 'Notas naturais em todas as cordas' }));
    expect(
      screen.getByText('No instrumento: Violão de nylon (afinação padrão).'),
    ).toBeInTheDocument();
  });

  it('has a Lessons tab, and a concluded lesson keeps its mark while the app is open', () => {
    renderApp();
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

describe('App, closed and opened again (US-901)', () => {
  /** Opens the app on the same storage, as a new visit does. */
  async function open(storage: KeyValueStore) {
    cleanup();
    const repository = createProgressRepository(storage);
    const { container } = renderApp(repository, await startProgress(repository));
    return container.firstElementChild;
  }
  const saved = (storage: KeyValueStore) => createProgressRepository(storage).load();

  it('keeps the notation, the look, the instrument and the volume', async () => {
    const { storage } = createInMemoryPlatform();
    await open(storage);
    fireEvent.click(screen.getByRole('switch', { name: /solfejo/ }));
    fireEvent.click(screen.getByRole('switch', { name: 'Visual Madeira' }));
    fireEvent.change(screen.getByRole('combobox', { name: 'Instrumento' }), {
      target: { value: 'classical-nylon-standard' },
    });
    fireEvent.change(screen.getByRole('slider', { name: 'Volume' }), { target: { value: '25' } });
    await waitFor(async () => expect((await saved(storage)).settings.volume).toBe(0.25));

    setVolume.mockClear();
    expect(await open(storage)).toHaveAttribute('data-theme', 'wood');
    expect(screen.getByRole('switch', { name: /solfejo/ })).toBeChecked();
    expect(screen.getByRole('combobox', { name: 'Instrumento' })).toHaveValue(
      'classical-nylon-standard',
    );
    expect(screen.getByRole('slider', { name: 'Volume' })).toHaveValue('25');
    expect(setVolume).toHaveBeenLastCalledWith(0.25);
  });

  it('keeps the concluded lessons and the answers', async () => {
    const { storage } = createInMemoryPlatform();
    await open(storage);
    fireEvent.click(screen.getByRole('tab', { name: 'Lições' }));
    fireEvent.click(
      screen.getByRole('button', { name: 'Intervalos: número, qualidade e semitons' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Concluir lição' }));
    fireEvent.click(screen.getByRole('button', { name: 'Terças, quarta e quinta' }));
    fireEvent.click(screen.getByRole('button', { name: '3ª maior' }));
    await waitFor(async () =>
      expect((await saved(storage)).exerciseStats['identify-interval']?.attempts).toBe(1),
    );

    await open(storage);
    fireEvent.click(screen.getByRole('tab', { name: 'Lições' }));
    expect(
      screen.getByRole('button', { name: /^Intervalos: número.*concluída/ }),
    ).toBeInTheDocument();
  });

  it('does not erase what another tab saved', async () => {
    const { storage } = createInMemoryPlatform();
    await open(storage);
    const otherTab = createProgressRepository(storage);
    await otherTab.save({ ...EMPTY_PROGRESS, completedLessons: ['beginner-intervals'] });

    fireEvent.click(screen.getByRole('switch', { name: 'Visual Madeira' }));
    await waitFor(async () => expect((await saved(storage)).settings.theme).toBe('wood'));
    expect((await saved(storage)).completedLessons).toEqual(['beginner-intervals']);
  });

  it('goes back to the guitar when the saved instrument no longer exists', async () => {
    const { storage } = createInMemoryPlatform();
    await createProgressRepository(storage).save({
      ...EMPTY_PROGRESS,
      settings: { instrumentId: 'lute' },
    });
    await open(storage);
    expect(screen.getByRole('table', { name: /Guitarra/ })).toBeInTheDocument();
  });

  it('keeps the record of a drill (US-603)', async () => {
    const { storage } = createInMemoryPlatform();
    await open(storage);
    const title = 'Treino com metrônomo: escala maior';
    fireEvent.click(screen.getByRole('tab', { name: 'Praticar' }));
    fireEvent.click(screen.getByRole('button', { name: title }));
    fireEvent.click(screen.getByRole('button', { name: 'Começar a rodada' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Consegui' }));
    expect(screen.getByText('Recorde: 60 BPM')).toBeInTheDocument();
    await waitFor(async () => {
      expect((await createProgressRepository(storage).load()).bestBpm).toEqual({
        'C-major-eighth': 60,
      });
    });
  });

  it('saves the sequences with a name, and keeps them on the device (US-311)', async () => {
    const { storage } = createInMemoryPlatform();
    await open(storage);
    const button = (name: string) => screen.getByRole('button', { name });
    const note = (string: number, fret: number) => {
      const row = screen.getByRole('rowheader', { name: `Corda ${string}` }).closest('tr')!;
      fireEvent.click(within(within(row).getAllByRole('cell')[fret]!).getByRole('button'));
    };
    const savedList = () =>
      within(screen.getByRole('list', { name: 'Sequências salvas' }))
        .getAllByRole('listitem')
        .map((item) => item.querySelector('strong')?.textContent);

    fireEvent.click(screen.getByRole('radio', { name: 'Livre' }));
    expect(screen.getByText('Nenhuma sequência salva ainda.')).toBeInTheDocument();
    const name = screen.getByRole('textbox', { name: 'Nome da sequência' });
    fireEvent.change(name, { target: { value: 'Riff em Ré' } });
    expect(button('Salvar como nova')).toBeDisabled(); // no steps yet
    note(5, 5);
    note(4, 7);
    fireEvent.click(button('Acrescentar passo'));
    fireEvent.click(button('Salvar como nova'));
    expect(savedList()).toEqual(['Riff em Ré']);
    expect(screen.getByText('Aberta: Riff em Ré.')).toBeInTheDocument();
    expect(name).toHaveValue('');

    // A rest more, saved in the same one.
    fireEvent.click(button('Acrescentar pausa'));
    fireEvent.click(button('Salvar as mudanças'));
    await waitFor(async () => {
      expect(readSequences(await saved(storage)).map(({ steps }) => steps.length)).toEqual([2]);
    });

    await open(storage);
    fireEvent.click(screen.getByRole('radio', { name: 'Livre' }));
    expect(screen.getByText('Ainda não há passos.')).toBeInTheDocument();
    expect(screen.getByText('2 passos')).toBeInTheDocument();
    fireEvent.click(button('Abrir Riff em Ré'));
    expect(screen.getByRole('list', { name: 'Passos da sequência' }).textContent).toContain(
      'Pausa · semínima',
    );

    fireEvent.click(button('Renomear Riff em Ré'));
    const newName = screen.getByRole('textbox', { name: 'Novo nome de Riff em Ré' });
    fireEvent.change(newName, { target: { value: '  Ré5 e pausa ' } });
    fireEvent.click(button('Salvar nome'));
    expect(savedList()).toEqual(['Ré5 e pausa']);

    fireEvent.click(button('Apagar Ré5 e pausa'));
    expect(screen.getByText('Apagar Ré5 e pausa? Não dá para desfazer.')).toBeInTheDocument();
    fireEvent.click(button('Cancelar'));
    expect(savedList()).toEqual(['Ré5 e pausa']);
    fireEvent.click(button('Apagar Ré5 e pausa'));
    fireEvent.click(button('Apagar'));
    expect(screen.getByText('Nenhuma sequência salva ainda.')).toBeInTheDocument();
    expect(screen.queryByText(/^Aberta:/)).not.toBeInTheDocument();
    await waitFor(async () => expect(readSequences(await saved(storage))).toEqual([]));
  });

  it('asks before opening a saved sequence over steps that are not saved (US-312)', async () => {
    const { storage } = createInMemoryPlatform();
    await open(storage);
    const button = (name: string) => screen.getByRole('button', { name });
    const note = (string: number, fret: number) => {
      const row = screen.getByRole('rowheader', { name: `Corda ${string}` }).closest('tr')!;
      fireEvent.click(within(within(row).getAllByRole('cell')[fret]!).getByRole('button'));
    };
    const stepsText = () =>
      screen.queryByRole('list', { name: 'Passos da sequência' })?.textContent ?? '';
    const question = /não estão salvos\. Descartar e abrir Riff\?/;

    fireEvent.click(screen.getByRole('radio', { name: 'Livre' }));
    note(5, 5);
    fireEvent.click(button('Acrescentar passo'));
    fireEvent.change(screen.getByRole('textbox', { name: 'Nome da sequência' }), {
      target: { value: 'Riff' },
    });
    fireEvent.click(button('Salvar como nova'));

    // Equal to a saved one: opens without asking.
    fireEvent.click(button('Abrir Riff'));
    expect(screen.queryByText(question)).not.toBeInTheDocument();

    // A step more, not saved: asks, and cancelling keeps the panel as it was.
    fireEvent.click(button('Acrescentar pausa'));
    const before = stepsText();
    fireEvent.click(button('Abrir Riff'));
    expect(screen.getByText(question)).toBeInTheDocument();
    fireEvent.click(button('Cancelar'));
    expect(screen.queryByText(question)).not.toBeInTheDocument();
    expect(stepsText()).toBe(before);

    // Discarding opens the saved one.
    fireEvent.click(button('Abrir Riff'));
    fireEvent.click(button('Descartar e abrir'));
    expect(stepsText()).not.toContain('Pausa');
    expect(stepsText()).not.toBe('');
  });

  it('keeps the streak and the points (US-905)', async () => {
    const { storage } = createInMemoryPlatform();
    await open(storage);
    fireEvent.click(screen.getByRole('tab', { name: 'Praticar' }));
    fireEvent.click(screen.getByRole('button', { name: 'Treino com metrônomo: escala maior' }));
    fireEvent.click(screen.getByRole('button', { name: 'Começar a rodada' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Consegui' }));
    expect(screen.getByText('1 de 10 respostas')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Lições' }));
    fireEvent.click(screen.getByRole('button', { name: 'O alfabeto musical' }));
    fireEvent.click(screen.getByRole('button', { name: 'Concluir lição' }));
    await waitFor(async () => expect((await saved(storage)).streak?.current).toBe(1));
    expect((await saved(storage)).score).toEqual({ total: 10 });

    await open(storage);
    expect(screen.getByText('1 dia')).toBeInTheDocument();
    expect(screen.getByText('Já conta ✓')).toBeInTheDocument();
  });

  it('says so, and goes on working, when the browser refuses to save', async () => {
    const { storage } = createInMemoryPlatform();
    const full = { ...storage, set: () => Promise.reject(new StorageError('Full')) };
    const page = await open(full);
    expect(screen.queryByText(/não deixou salvar/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('switch', { name: 'Visual Madeira' }));
    expect(page).toHaveAttribute('data-theme', 'wood');
    expect(await screen.findByText(/não deixou salvar/)).toBeInTheDocument();
  });

  it('says when the saved progress could not be read', async () => {
    const { storage } = createInMemoryPlatform();
    await storage.set('progress', 'oops');
    await open(storage);
    expect(screen.getByText(/guardou uma cópia/)).toBeInTheDocument();
  });
});
