import type { AudioEngine } from '../../audio/index.ts';
import { createChord } from '../../core/chord/index.ts';
import { mutedStrings, voicingNotes, type ChordVoicing } from '../../core/fretboard/index.ts';
import {
  lowestPitch,
  type FretPosition,
  type InstrumentDefinition,
} from '../../core/instrument/index.ts';
import { formatChord, formatNote, type NotationStyle } from '../../core/notation/index.ts';
import { noteToString, type Note, type Pitch } from '../../core/pitch/index.ts';
import { createScale, findInScale, scaleUpAndDown } from '../../core/scale/index.ts';
import type { Visualization } from '../../lessons/lessons.ts';
import { Fretboard, type NoteMark } from '../fretboard/fretboard.tsx';
import { t } from '../strings.ts';
import styles from './lessons.module.css';

interface LessonVisualProps {
  readonly visualization: Visualization;
  readonly instrument: InstrumentDefinition;
  readonly voicings: readonly ChordVoicing[];
  readonly notation: NotationStyle;
  readonly audio: AudioEngine;
}

type MarkFunction = (note: Note, position: FretPosition) => NoteMark | undefined;

interface Shown {
  readonly markFor: MarkFunction;
  readonly sound?: { readonly kind: 'scale' | 'chord'; readonly pitches: readonly Pitch[] };
  readonly muted?: readonly number[];
  readonly center?: number;
  /** Said instead of the neck when there is nothing to show on this instrument. */
  readonly missing?: string;
}

const SECONDS_PER_NOTE = 0.4;

/** The neck of a lesson: a scale, a chord or some notes, named in the user's notation. */
export function LessonVisual(props: LessonVisualProps) {
  const { instrument, notation, audio } = props;
  const shown = show(props);

  if (shown.missing) return <p className={styles.missing}>{shown.missing}</p>;
  const { sound } = shown;
  return (
    <div className={styles.visual}>
      <Fretboard
        instrument={instrument}
        markFor={shown.markFor}
        centerFret={shown.center}
        mutedStrings={shown.muted}
        onPlay={(pitch) => audio.playTogether([pitch])}
      />
      <div className={styles.listen}>
        {sound && (
          <button
            type="button"
            className={styles.play}
            onClick={() =>
              sound.kind === 'chord'
                ? audio.playTogether(sound.pitches)
                : void audio.playSequence(sound.pitches, SECONDS_PER_NOTE)
            }
          >
            {t(sound.kind === 'chord' ? 'sound.playChord' : 'sound.playScale')}
          </button>
        )}
        <p>{t('lesson.listen')}</p>
      </div>
    </div>
  );

  function show({ visualization, voicings }: LessonVisualProps): Shown {
    switch (visualization.type) {
      case 'scale': {
        const scale = createScale(visualization.root, visualization.scale);
        return {
          markFor: (sound) => {
            const found = findInScale(scale, sound);
            return (
              found && {
                label: formatNote(found.note, notation),
                role: found.interval.number === 1 ? 'root' : 'scale',
              }
            );
          },
          sound: { kind: 'scale', pitches: scaleUpAndDown(scale, lowestPitch(instrument)) },
        };
      }
      case 'chord': {
        const chord = createChord(visualization.root, visualization.chord);
        const voicing = voicings.find(
          (candidate) =>
            candidate.instruments.includes(instrument.id) &&
            candidate.chord.type === chord.type &&
            noteToString(candidate.chord.root) === noteToString(chord.root),
        );
        if (voicing === undefined) {
          return {
            markFor: () => undefined,
            missing: t('chord.none', { chord: formatChord(chord, notation) }),
          };
        }
        const notes = voicingNotes(instrument, voicing);
        const frets = notes.map(({ position }) => position.fret);
        return {
          markFor: (_sound, { string, fret }) => {
            const found = notes.find(
              ({ position }) => position.string === string && position.fret === fret,
            );
            return (
              found && {
                label: formatNote(found.note, notation),
                role: found.interval.number === 1 ? 'root' : 'chord',
              }
            );
          },
          sound: { kind: 'chord', pitches: notes.map(({ pitch }) => pitch) },
          muted: mutedStrings(voicing),
          center: (Math.min(...frets) + Math.max(...frets)) / 2,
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
  }
}
