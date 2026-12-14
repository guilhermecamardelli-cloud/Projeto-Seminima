// The only place that knows alphaTab (ADR-0005). It is loaded when a tablature first shows,
// so that it does not weigh on opening the app.
import fontUrl from '@coderline/alphatab/font/Bravura.woff2?url';
import { placeTogether } from '../../core/fretboard/index.ts';
import type { InstrumentDefinition } from '../../core/instrument/index.ts';
import { midiToPitch, pitchToMidi } from '../../core/pitch/index.ts';
import { scoreTex } from './alphatex.ts';
import {
  InvalidScoreFileError,
  type CreateFileScoreRenderer,
  type CreateScoreRenderer,
  type ScoreRenderer,
  type TablatureScore,
} from './score-renderer.ts';

/** The theme's colors, read when drawing (both looks are light; product decision 27). */
function themeColor(element: HTMLElement, name: string, fallback: string): string {
  return getComputedStyle(element).getPropertyValue(name).trim() || fallback;
}

type AlphaTab = typeof import('@coderline/alphatab/core');

/**
 * What both renderers share: the library, set up for the app, drawing in a surface of its own
 * inside the element. `draw` resolves when the drawing it starts is on screen.
 */
async function setUp(element: HTMLElement, layout: 'line' | 'page') {
  // The core only: the main entry also brings the worker and the audio worklet, which the app
  // does not use (useWorkers is off, and the sound is the app's own).
  const alphaTab: AlphaTab = await import('@coderline/alphatab/core');
  const { FontFileFormat, LayoutMode, NotationElement, TabRhythmMode } = alphaTab;
  const { Color } = alphaTab.model;

  const settings = new alphaTab.Settings();
  // The font comes with the app's files: without this, alphaTab looks for it next to its script.
  settings.core.smuflFontSources = new Map([[FontFileFormat.Woff2, fontUrl]]);
  // One copy of the code: a worker would load the library a second time (ADR-0005).
  settings.core.useWorkers = false;
  // The sound is the app's own (ADR-0006).
  settings.player.enablePlayer = false;
  // A sequence is one line that scrolls sideways (US-701), with the staff over the tablature
  // (US-702); a file wraps its bars to the width of the screen (US-703).
  settings.display.layoutMode = layout === 'line' ? LayoutMode.Horizontal : LayoutMode.Page;
  settings.notation.rhythmMode = TabRhythmMode.ShowWithBars;
  const hidden = [NotationElement.GuitarTuning, NotationElement.EffectDynamics];
  if (layout === 'line') hidden.push(NotationElement.ScoreTitle, NotationElement.TrackNames);
  for (const element of hidden) settings.notation.elements.set(element, false);

  const surface = document.createElement('div');
  element.replaceChildren(surface);
  const api = new alphaTab.AlphaTabApi(surface, settings);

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
      resources.scoreInfoColor = text;
    }
    if (soft) {
      resources.staffLineColor = soft;
      resources.barNumberColor = soft;
    }
  }

  return {
    alphaTab,
    api,
    settings,
    surface,
    /** Draws in the theme's colors of the moment. */
    draw: (start: () => void): Promise<void> => {
      colors();
      api.updateSettings();
      return new Promise((resolve, reject) => {
        pending?.resolve();
        pending = { resolve, reject };
        start();
      });
    },
    destroy: () => {
      pending?.resolve();
      pending = undefined;
      api.destroy();
      // Only its own surface: a renderer made after it may already be drawing in the element.
      surface.remove();
    },
  };
}

export const createAlphaTabRenderer: CreateScoreRenderer = async (element) => {
  const { api, surface, draw, destroy } = await setUp(element, 'line');
  let drawn: TablatureScore | undefined;
  let marks: HTMLElement[] = [];

  function clearMarks() {
    for (const mark of marks) mark.remove();
    marks = [];
  }

  const renderer: ScoreRenderer = {
    show(score) {
      clearMarks();
      drawn = score;
      return draw(() => api.tex(scoreTex(score)));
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
      destroy();
    },
  };
  return renderer;
};

type Score = InstanceType<AlphaTab['model']['Score']>;

/**
 * Shows every staff as staff and tablature (US-703). A file without strings and frets, as most
 * MusicXML, gets them from the core in the tuning of the app's instrument (decision 74).
 */
function placeOn(score: Score, instrument: InstrumentDefinition) {
  const strings = [...instrument.strings].sort((a, b) => a.index - b.index);
  for (const staff of score.tracks.flatMap((track) => track.staves)) {
    if (staff.isPercussion) continue;
    staff.showStandardNotation = true;
    staff.showTablature = true;
    const beats = staff.bars.flatMap((bar) => bar.voices.flatMap((voice) => voice.beats));
    if (beats.every((beat) => beat.notes.every((note) => note.isStringed))) continue;
    // alphaTab lists the strings from the highest, as the app does.
    staff.stringTuning.tunings = strings.map(({ open }) => pitchToMidi(open));
    for (const beat of beats) {
      const notes = beat.notes;
      const places = placeTogether(
        instrument,
        notes.map((note) => midiToPitch(note.realValue, 'sharps')),
      );
      notes.forEach((note, at) => {
        const place = places[at];
        if (place === undefined) return;
        // In alphaTab, string 1 is the lowest; in the app, the thinnest.
        note.string = strings.length - place.string + 1;
        note.fret = place.fret;
      });
    }
  }
}

export const createAlphaTabFileRenderer: CreateFileScoreRenderer = async (element) => {
  const { alphaTab, api, settings, draw, destroy } = await setUp(element, 'page');
  let score: Score | undefined;
  return {
    load(bytes, instrument) {
      try {
        // Read here, in the page: the file is never sent anywhere (US-703).
        score = alphaTab.importer.ScoreLoader.loadScoreFromBytes(bytes, settings);
      } catch (error) {
        return Promise.reject(new InvalidScoreFileError('Not a score file', { cause: error }));
      }
      placeOn(score, instrument);
      return Promise.resolve({
        title: score.title,
        tracks: score.tracks.map((track, index) => track.name || String(index + 1)),
      });
    },
    showTrack(index) {
      const loaded = score;
      if (loaded === undefined) return Promise.resolve();
      return draw(() => api.renderScore(loaded, [index]));
    },
    destroy,
  };
};
