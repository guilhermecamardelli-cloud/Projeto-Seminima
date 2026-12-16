import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { loadInstruments } from '../../lessons/instruments.ts';
import type { PickedFile } from '../../platform/index.ts';
import { createInMemoryFiles } from '../../platform/memory/index.ts';
import { SCORE_FILE_EXTENSIONS, ScoreFileView } from './score-file-view.tsx';
import {
  InvalidScoreFileError,
  type CreateFileScoreRenderer,
  type FileScoreRenderer,
} from './score-renderer.ts';

const guitar = loadInstruments()[0]!;
const song: PickedFile = { name: 'estudo.gp', bytes: new Uint8Array([1]) };
const junk: PickedFile = { name: 'foto.jpg', bytes: new Uint8Array([2]) };

/** Reads `estudo.gp` as a file with two tracks, and anything else as not a score. */
function fakeRenderer() {
  const renderer = {
    load: vi.fn<FileScoreRenderer['load']>((bytes) =>
      bytes[0] === 1
        ? Promise.resolve({ title: 'Estudo em Mi', tracks: ['Guitarra', 'Baixo'] })
        : Promise.reject(new InvalidScoreFileError('no')),
    ),
    showTrack: vi.fn<FileScoreRenderer['showTrack']>(() => Promise.resolve()),
    destroy: vi.fn(),
  };
  const create = vi.fn<CreateFileScoreRenderer>(() => Promise.resolve(renderer));
  return { renderer, create };
}

function renderView(files: readonly PickedFile[]) {
  const service = createInMemoryFiles(files);
  const fake = fakeRenderer();
  const view = render(
    <ScoreFileView
      files={service}
      instrument={guitar}
      createRenderer={fake.create}
      theme="measure"
    />,
  );
  return { service, ...fake, view };
}

const openButton = () => screen.getByRole('button', { name: 'Abrir arquivo' });

describe('ScoreFileView (US-703)', () => {
  it('loads the library only when a file is chosen, and offers Guitar Pro and MusicXML', async () => {
    const { service, create, renderer } = renderView([song]);
    expect(create).not.toHaveBeenCalled();
    fireEvent.click(openButton());
    expect(await screen.findByText('Aberto: estudo.gp (Estudo em Mi).')).toBeInTheDocument();
    expect(service.asked).toEqual([SCORE_FILE_EXTENSIONS]);
    expect(SCORE_FILE_EXTENSIONS).toEqual(expect.arrayContaining(['.gp5', '.musicxml']));
    // The track is drawn after the file name shows up: wait for it, or the test is flaky in CI.
    await waitFor(() => expect(renderer.showTrack).toHaveBeenLastCalledWith(0));
    expect(renderer.load).toHaveBeenCalledWith(song.bytes, guitar);
    expect(screen.getByRole('img', { name: 'Partitura do arquivo aberto' })).toBeVisible();
  });

  it('shows another track when the user picks it', async () => {
    const { renderer } = renderView([song]);
    fireEvent.click(openButton());
    const track = await screen.findByRole('combobox', { name: 'Faixa' });
    fireEvent.change(track, { target: { value: '1' } });
    await waitFor(() => expect(renderer.showTrack).toHaveBeenLastCalledWith(1));
  });

  it('says clearly when the file is not a score, and keeps nothing drawn', async () => {
    renderView([junk]);
    fireEvent.click(openButton());
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não deu para ler foto.jpg. Escolha um arquivo Guitar Pro ou MusicXML.',
    );
    expect(screen.queryByRole('img', { name: 'Partitura do arquivo aberto' })).toBeNull();
  });

  it('does nothing when the user cancels', async () => {
    const { create, service } = renderView([]);
    fireEvent.click(openButton());
    await waitFor(() => expect(service.asked).toHaveLength(1));
    expect(create).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('draws again when the look changes, and lets the library go when it leaves', async () => {
    const { renderer, view } = renderView([song]);
    fireEvent.click(openButton());
    await screen.findByText(/^Aberto:/);
    await waitFor(() => expect(renderer.showTrack).toHaveBeenCalledTimes(1));
    view.rerender(
      <ScoreFileView
        files={createInMemoryFiles([])}
        instrument={guitar}
        createRenderer={vi.fn()}
        theme="wood"
      />,
    );
    await waitFor(() => expect(renderer.showTrack).toHaveBeenCalledTimes(2));
    view.unmount();
    await waitFor(() => expect(renderer.destroy).toHaveBeenCalled());
  });

  it('says so when drawing fails', async () => {
    const { renderer } = renderView([song]);
    renderer.showTrack.mockRejectedValue(new Error('no layout'));
    fireEvent.click(openButton());
    expect(await screen.findByRole('alert')).toHaveTextContent('Não deu para mostrar a partitura');
  });
});
