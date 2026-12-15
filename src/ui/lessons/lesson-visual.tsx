import type { AudioEngine } from '../../audio/index.ts';
import {
  intervalShapeNote,
  pentatonicBoxes,
  type ChordVoicing,
} from '../../core/fretboard/index.ts';
import { lowestPitch, pitchAt, type InstrumentDefinition } from '../../core/instrument/index.ts';
import { parseInterval, type Interval } from '../../core/interval/index.ts';
import { formatDegree, formatNote, type NotationStyle } from '../../core/notation/index.ts';
import type { Note } from '../../core/pitch/index.ts';
import { CHORD_FORMULAS, createChord } from '../../core/chord/index.ts';
import { areEnharmonic } from '../../core/pitch/index.ts';
import {
  createMode,
  createScale,
  MODE_FORMULAS,
  SCALE_FORMULAS,
  scaleUpAndDown,
} from '../../core/scale/index.ts';
import type { Visualization } from '../../lessons/lessons.ts';
import { t } from '../strings.ts';
import { LessonChords, type ChordsVisualization } from './lesson-chords.tsx';
import { LessonNeck, type Drawing } from './lesson-neck.tsx';
import styles from './lessons.module.css';

interface LessonVisualProps {
  readonly visualization: Visualization;
  readonly instrument: InstrumentDefinition;
  readonly voicings: readonly ChordVoicing[];
  readonly notation: NotationStyle;
  readonly audio: AudioEngine;
}

const UNISON = parseInterval('P1');

/** The neck of a lesson: a scale, some chords or some notes, named in the user's notation. */
export function LessonVisual({ visualization, ...shared }: LessonVisualProps) {
  if (visualization.type === 'chords' || visualization.type === 'progression') {
    return <LessonChords visualization={visualization} {...shared} />;
  }
  const { instrument, notation, audio } = shared;
  const drawing = draw(visualization, instrument, notation);
  // It may not fit on the neck of this instrument.
  if (drawing === undefined) return <p className={styles.missing}>{t('lesson.noFit')}</p>;
  return (
    <div className={styles.visual}>
      <LessonNeck drawing={drawing} instrument={instrument} audio={audio} />
    </div>
  );
}

function draw(
  visualization: Exclude<Visualization, ChordsVisualization>,
  instrument: InstrumentDefinition,
  notation: NotationStyle,
): Drawing | undefined {
  switch (visualization.type) {
    case 'scale': {
      const scale = createScale(visualization.root, visualization.scale);
      const { box: which } = visualization;
      const box =
        which === undefined
          ? undefined
          : pentatonicBoxes(instrument, scale)[which === true ? 0 : which - 1];
      if (which !== undefined && box === undefined) return undefined;
      const frets = box ? ([box.firstFret, box.lastFret] as const) : visualization.frets;
      return notesOnNeck(scale, SCALE_FORMULAS[scale.type], visualization.labels, frets);
    }
    case 'mode': {
      const mode = createMode(visualization.root, visualization.mode);
      const formula = MODE_FORMULAS[visualization.mode];
      return notesOnNeck(mode, formula, visualization.labels, visualization.frets);
    }
    case 'arpeggio': {
      const chord = createChord(visualization.root, visualization.chord);
      const formula = CHORD_FORMULAS[visualization.chord];
      return notesOnNeck(chord, formula, visualization.labels, visualization.frets);
    }
    case 'intervals': {
      const { root, intervals } = visualization;
      const known = instrument.strings.some(({ index }) => index === root.string);
      if (!known || root.fret > instrument.frets) return undefined;
      const rootNote = pitchAt(instrument, root).note;
      const notes = intervals.map((name) =>
        intervalShapeNote(instrument, root, parseInterval(name)),
      );
      if (notes.some((note) => note === undefined)) return undefined;
      const label = labelFunction(visualization.labels);
      return {
        markFor: (_sound, { string, fret }) => {
          if (string === root.string && fret === root.fret) {
            return { label: label(rootNote, UNISON), role: 'root' };
          }
          const found = notes.find(
            (note) => note?.position.string === string && note.position.fret === fret,
          );
          return found && { label: label(found.note, found.interval), role: 'scale' };
        },
        center: root.fret + 1,
      };
    }
    case 'notes': {
      const { strings, maxFret = instrument.frets, notes } = visualization;
      return {
        markFor: (sound, position) => {
          if (strings && !strings.includes(position.string)) return undefined;
          if (position.fret > maxFret) return undefined;
          if (notes === 'natural' && sound.accidental !== 0) return undefined;
          return { label: formatNote(sound, notation), role: 'plain' };
        },
        center: maxFret / 2,
      };
    }
  }

  /**
   * Notes with their intervals from the root, over the neck or between two frets: a scale, a
   * mode or an arpeggio. The sound goes up and down them from the lowest fret shown.
   */
  function notesOnNeck(
    source: { readonly root: Note; readonly notes: readonly Note[] },
    formula: readonly Interval[],
    labels: 'name' | 'degree',
    frets: readonly [number, number] | undefined,
  ): Drawing | undefined {
    const [from, to] = frets ?? [0, instrument.frets];
    if (to > instrument.frets) return undefined;
    const label = labelFunction(labels);
    return {
      markFor: (sound, position) => {
        if (position.fret < from || position.fret > to) return undefined;
        const index = source.notes.findIndex((note) => areEnharmonic(note, sound));
        const [note, interval] = [source.notes[index], formula[index]];
        if (note === undefined || interval === undefined) return undefined;
        return { label: label(note, interval), role: interval.number === 1 ? 'root' : 'scale' };
      },
      sound: { kind: 'scale', pitches: scaleUpAndDown(source, lowestPitch(instrument, from)) },
      ...(from > 0 || to < instrument.frets ? { center: (from + to) / 2 } : {}),
    };
  }

  function labelFunction(labels: 'name' | 'degree') {
    return (note: Note, interval: Interval) =>
      labels === 'name' ? formatNote(note, notation) : formatDegree(interval);
  }
}
