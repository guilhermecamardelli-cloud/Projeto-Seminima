import type { AudioEngine } from '../../audio/index.ts';
import {
  firstPentatonicBox,
  intervalShapeNote,
  type ChordVoicing,
} from '../../core/fretboard/index.ts';
import { lowestPitch, pitchAt, type InstrumentDefinition } from '../../core/instrument/index.ts';
import { parseInterval, type Interval } from '../../core/interval/index.ts';
import { formatDegree, formatNote, type NotationStyle } from '../../core/notation/index.ts';
import type { Note } from '../../core/pitch/index.ts';
import { createScale, findInScale, scaleUpAndDown } from '../../core/scale/index.ts';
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
      const box = visualization.box ? firstPentatonicBox(instrument, scale) : undefined;
      const [from, to] = box
        ? [box.firstFret, box.lastFret]
        : (visualization.frets ?? [0, instrument.frets]);
      if ((visualization.box && box === undefined) || to > instrument.frets) return undefined;
      const label = labelFunction(visualization.labels);
      return {
        markFor: (sound, position) => {
          if (position.fret < from || position.fret > to) return undefined;
          const found = findInScale(scale, sound);
          return (
            found && {
              label: label(found.note, found.interval),
              role: found.interval.number === 1 ? 'root' : 'scale',
            }
          );
        },
        sound: { kind: 'scale', pitches: scaleUpAndDown(scale, lowestPitch(instrument, from)) },
        ...(from > 0 || to < instrument.frets ? { center: (from + to) / 2 } : {}),
      };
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

  function labelFunction(labels: 'name' | 'degree') {
    return (note: Note, interval: Interval) =>
      labels === 'name' ? formatNote(note, notation) : formatDegree(interval);
  }
}
