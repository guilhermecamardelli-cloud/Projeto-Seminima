import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { NoteSequence } from '../../core/sequence/index.ts';
import { loadInstruments } from '../../lessons/instruments.ts';
import type { CreateScoreRenderer, ScoreRenderer } from './score-renderer.ts';
import { Tablature } from './tablature.tsx';

const guitar = loadInstruments().find((i) => i.id === 'guitar-6-standard')!;
const sequence: NoteSequence = [{ notes: [{ string: 1, fret: 0 }], value: 'whole' }];

/** A renderer whose drawing ends when the test says so. */
function controlledRenderer() {
  let finish: (() => void) | undefined;
  let fail: ((error: Error) => void) | undefined;
  const renderer = {
    show: vi.fn(
      () =>
        new Promise<void>((resolve, reject) => {
          finish = resolve;
          fail = reject;
        }),
    ),
    highlight: vi.fn<ScoreRenderer['highlight']>(),
    destroy: vi.fn(),
  };
  return {
    renderer,
    createRenderer: vi.fn<CreateScoreRenderer>(() => Promise.resolve(renderer)),
    finish: () => finish?.(),
    fail: () => fail?.(new Error('no font')),
  };
}

describe('Tablature', () => {
  it('draws again in the new colors when the look changes, keeping the mark (#84)', async () => {
    const fake = controlledRenderer();
    const tablature = (theme: 'measure' | 'wood') => (
      <Tablature
        instrument={guitar}
        sequence={sequence}
        playingStep={0}
        createRenderer={fake.createRenderer}
        theme={theme}
      />
    );
    const { rerender } = render(tablature('measure'));
    await waitFor(() => expect(fake.renderer.show).toHaveBeenCalledTimes(1));
    fake.finish();
    await waitFor(() => expect(fake.renderer.highlight).toHaveBeenCalledTimes(1));

    rerender(tablature('wood'));
    await waitFor(() => expect(fake.renderer.show).toHaveBeenCalledTimes(2));
    // The new drawing clears the mark, so it goes back once the drawing is on screen.
    fake.finish();
    await waitFor(() => expect(fake.renderer.highlight).toHaveBeenCalledTimes(2));
    expect(fake.renderer.highlight).toHaveBeenLastCalledWith(0);
  });

  it('says it is getting ready until the drawing is on screen', async () => {
    const fake = controlledRenderer();
    render(
      <Tablature
        instrument={guitar}
        sequence={sequence}
        playingStep={undefined}
        createRenderer={fake.createRenderer}
        theme="measure"
      />,
    );
    expect(screen.getByText('Preparando a pauta e a tablatura…')).toBeInTheDocument();
    await waitFor(() => expect(fake.renderer.show).toHaveBeenCalled());
    fake.finish();
    await waitFor(() =>
      expect(screen.queryByText('Preparando a pauta e a tablatura…')).not.toBeInTheDocument(),
    );
  });

  it('marks the step only once the drawing is ready', async () => {
    const fake = controlledRenderer();
    const { rerender } = render(
      <Tablature
        instrument={guitar}
        sequence={sequence}
        playingStep={0}
        createRenderer={fake.createRenderer}
        theme="measure"
      />,
    );
    await waitFor(() => expect(fake.renderer.show).toHaveBeenCalled());
    expect(fake.renderer.highlight).not.toHaveBeenCalled();
    fake.finish();
    await waitFor(() => expect(fake.renderer.highlight).toHaveBeenLastCalledWith(0));
    rerender(
      <Tablature
        instrument={guitar}
        sequence={sequence}
        playingStep={undefined}
        createRenderer={fake.createRenderer}
        theme="measure"
      />,
    );
    expect(fake.renderer.highlight).toHaveBeenLastCalledWith(undefined);
  });

  it('explains when the drawing fails, and leaves the steps to the list', async () => {
    const fake = controlledRenderer();
    render(
      <Tablature
        instrument={guitar}
        sequence={sequence}
        playingStep={undefined}
        createRenderer={fake.createRenderer}
        theme="measure"
      />,
    );
    await waitFor(() => expect(fake.renderer.show).toHaveBeenCalled());
    fake.fail();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não deu para mostrar a pauta e a tablatura agora.',
    );
  });

  it('explains when the library cannot be loaded', async () => {
    render(
      <Tablature
        instrument={guitar}
        sequence={sequence}
        playingStep={undefined}
        createRenderer={() => Promise.reject(new Error('offline'))}
        theme="measure"
      />,
    );
    expect(await screen.findByRole('alert')).toBeInTheDocument();
  });

  it('lets the renderer go when it leaves the screen', async () => {
    const fake = controlledRenderer();
    const { unmount } = render(
      <Tablature
        instrument={guitar}
        sequence={sequence}
        playingStep={undefined}
        createRenderer={fake.createRenderer}
        theme="measure"
      />,
    );
    await waitFor(() => expect(fake.renderer.show).toHaveBeenCalled());
    unmount();
    expect(fake.renderer.destroy).toHaveBeenCalled();
  });

  it('lets a renderer go that arrives after it left the screen', async () => {
    const fake = controlledRenderer();
    const { unmount } = render(
      <Tablature
        instrument={guitar}
        sequence={sequence}
        playingStep={undefined}
        createRenderer={fake.createRenderer}
        theme="measure"
      />,
    );
    unmount();
    await waitFor(() => expect(fake.renderer.destroy).toHaveBeenCalled());
    expect(fake.renderer.show).not.toHaveBeenCalled();
  });
});
