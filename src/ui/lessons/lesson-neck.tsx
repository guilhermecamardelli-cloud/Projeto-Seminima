import type { AudioEngine } from '../../audio/index.ts';
import type { FretPosition, InstrumentDefinition } from '../../core/instrument/index.ts';
import type { Note, Pitch } from '../../core/pitch/index.ts';
import { Fretboard, type NoteMark } from '../fretboard/fretboard.tsx';
import { t } from '../strings.ts';
import styles from './lessons.module.css';

/** What to draw on the neck of a lesson, and what to play. */
export interface Drawing {
  readonly markFor: (note: Note, position: FretPosition) => NoteMark | undefined;
  readonly sound?: { readonly kind: 'scale' | 'chord'; readonly pitches: readonly Pitch[] };
  readonly muted?: readonly number[];
  readonly center?: number;
}

interface LessonNeckProps {
  readonly drawing: Drawing;
  readonly instrument: InstrumentDefinition;
  readonly audio: AudioEngine;
}

const SECONDS_PER_NOTE = 0.4;

/** The neck with a drawing, and the button to hear all of it. */
export function LessonNeck({ drawing, instrument, audio }: LessonNeckProps) {
  const { markFor, sound, muted, center } = drawing;
  return (
    <>
      <Fretboard
        instrument={instrument}
        markFor={markFor}
        centerFret={center}
        mutedStrings={muted}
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
    </>
  );
}
