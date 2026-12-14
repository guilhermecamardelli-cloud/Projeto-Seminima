// The only place that knows alphaTab (ADR-0005). It is loaded when a tablature first shows,
// so that it does not weigh on opening the app.
import fontUrl from '@coderline/alphatab/font/Bravura.woff2?url';
import { scoreTex } from './alphatex.ts';
import type { CreateScoreRenderer, ScoreRenderer, TablatureScore } from './score-renderer.ts';

/** The theme's colors, read when drawing (both looks are light; product decision 27). */
function themeColor(element: HTMLElement, name: string, fallback: string): string {
  return getComputedStyle(element).getPropertyValue(name).trim() || fallback;
}

export const createAlphaTabRenderer: CreateScoreRenderer = async (element) => {
  // The core only: the main entry also brings the worker and the audio worklet, which the app
  // does not use (useWorkers is off, and the sound is the app's own).
  const alphaTab = await import('@coderline/alphatab/core');
  const { FontFileFormat, LayoutMode, NotationElement, TabRhythmMode } = alphaTab;
  const { Color } = alphaTab.model;

  const settings = new alphaTab.Settings();
  // The font comes with the app's files: without this, alphaTab looks for it next to its script.
  settings.core.smuflFontSources = new Map([[FontFileFormat.Woff2, fontUrl]]);
  // One copy of the code: a worker would load the library a second time (ADR-0005).
  settings.core.useWorkers = false;
  // The sound is the app's own (ADR-0006).
  settings.player.enablePlayer = false;
  // One line that scrolls sideways (US-701), with the staff over the tablature (US-702).
  settings.display.layoutMode = LayoutMode.Horizontal;
  settings.notation.rhythmMode = TabRhythmMode.ShowWithBars;
  for (const hidden of [
    NotationElement.ScoreTitle,
    NotationElement.TrackNames,
    NotationElement.GuitarTuning,
    NotationElement.EffectDynamics,
  ]) {
    settings.notation.elements.set(hidden, false);
  }

  const surface = document.createElement('div');
  element.replaceChildren(surface);
  const api = new alphaTab.AlphaTabApi(surface, settings);

  let drawn: TablatureScore | undefined;
  let marks: HTMLElement[] = [];
  let pending: { resolve: () => void; reject: (error: Error) => void } | undefined;
  api.renderFinished.on(() => {
    pending?.resolve();
    pending = undefined;
  });
  api.error.on((error) => {
    pending?.reject(error);
    pending = undefined;
  });

  function colors() {
    const text = Color.fromJson(themeColor(element, '--text', '#111827'));
    const soft = Color.fromJson(themeColor(element, '--text-soft', '#4a5362'));
    const resources = settings.display.resources;
    if (text) {
      resources.mainGlyphColor = text;
      resources.secondaryGlyphColor = text;
      resources.barSeparatorColor = text;
    }
    if (soft) {
      resources.staffLineColor = soft;
      resources.barNumberColor = soft;
    }
  }

  function clearMarks() {
    for (const mark of marks) mark.remove();
    marks = [];
  }

  const renderer: ScoreRenderer = {
    show(score) {
      clearMarks();
      drawn = score;
      colors();
      api.updateSettings();
      return new Promise((resolve, reject) => {
        pending?.resolve();
        pending = { resolve, reject };
        api.tex(scoreTex(score));
      });
    },

    highlight(step) {
      clearMarks();
      if (step === undefined || drawn === undefined) return;
      const beats = api.score?.tracks[0]?.staves[0]?.bars.flatMap((bar) => bar.voices[0]!.beats);
      const written = drawn.bars.flat();
      const layer = surface.querySelector<HTMLElement>('.at-surface');
      if (!beats || beats.length !== written.length || !layer) return;
      written.forEach((note, at) => {
        if (note.step !== step) return;
        const beat = api.boundsLookup?.findBeat(beats[at]!);
        if (!beat) return;
        // The width of the figure, the height of the staff and the tablature together (US-702).
        const line = beat.barBounds.masterBarBounds.realBounds;
        const bounds = { x: beat.realBounds.x, w: beat.realBounds.w, y: line.y, h: line.h };
        const mark = document.createElement('div');
        mark.dataset['testid'] = 'tablature-mark';
        Object.assign(mark.style, {
          position: 'absolute',
          left: `${bounds.x}px`,
          top: `${bounds.y}px`,
          width: `${bounds.w}px`,
          height: `${bounds.h}px`,
          pointerEvents: 'none',
          borderRadius: '0.25rem',
          background: 'color-mix(in srgb, var(--accent) 22%, transparent)',
        });
        layer.append(mark);
        marks.push(mark);
      });
      // Keeps the figure that sounds in sight on a long line.
      marks[0]?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'auto' });
    },

    destroy() {
      clearMarks();
      pending?.resolve();
      pending = undefined;
      api.destroy();
      // Only its own surface: a renderer made after it may already be drawing in the element.
      surface.remove();
    },
  };
  return renderer;
};
