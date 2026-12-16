import { useEffect, useId, useRef, useState } from 'react';
import type { AudioEngine } from '../../audio/index.ts';
import type { InstrumentDefinition } from '../../core/instrument/index.ts';
import { timeSteps } from '../../core/sequence/index.ts';
import type { Technique } from '../../lessons/techniques.ts';
import type { CreateScoreRenderer } from '../score/score-renderer.ts';
import { Tablature } from '../score/tablature.tsx';
import { t } from '../strings.ts';
import type { Theme } from '../theme/theme.ts';
import styles from './practice.module.css';

interface TechniqueLibraryProps {
  readonly techniques: readonly Technique[];
  readonly instrument: InstrumentDefinition;
  readonly createScore: CreateScoreRenderer;
  readonly theme: Theme;
  readonly audio: AudioEngine;
}

/** The exercise that sounds, by its place in the open technique, and the step that sounds. */
interface Playing {
  readonly exercise: number;
  readonly step: number | undefined;
}

/**
 * The library of techniques (US-801): pick one to read how it is done and see its graded
 * exercises as staff and tablature, with the tempo to start at and to reach. Each exercise
 * plays, with the step that sounds marked, at a tempo from the start up to the target (US-802).
 */
export function TechniqueLibrary({
  techniques,
  instrument,
  createScore,
  theme,
  audio,
}: TechniqueLibraryProps) {
  const [openId, setOpenId] = useState<string | undefined>(undefined);
  /** The tempo chosen for each exercise, by technique and place; the start tempo until then. */
  const [tempos, setTempos] = useState<Readonly<Record<string, number>>>({});
  const [playing, setPlaying] = useState<Playing | undefined>(undefined);
  const id = useId();
  const open = techniques.find((technique) => technique.id === openId);
  const playingRef = useRef(false);
  useEffect(() => {
    playingRef.current = playing !== undefined;
  }, [playing]);

  // Leaving the library stops what plays.
  useEffect(
    () => () => {
      if (playingRef.current) audio.stop();
    },
    [audio],
  );

  /** Opening another technique, or closing this one, stops what plays. */
  const choose = (techniqueId: string) => {
    if (playing !== undefined) audio.stop();
    setPlaying(undefined);
    setOpenId(techniqueId === openId ? undefined : techniqueId);
  };

  async function play(exercise: number, bpm: number) {
    if (open === undefined) return;
    const steps = open.exercises[exercise]!.steps;
    setPlaying({ exercise, step: 0 });
    try {
      await audio.playSteps(timeSteps(instrument, steps, bpm), {
        onStep: (step) => setPlaying({ exercise, step }),
      });
    } finally {
      setPlaying((now) => (now?.exercise === exercise ? undefined : now));
    }
  }

  return (
    <section className={styles.stats} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className={styles.heading}>
        {t('techniques.title')}
      </h2>
      <p className={styles.intro}>{t('techniques.intro')}</p>
      <ul className={styles.list}>
        {techniques.map((technique) => (
          <li key={technique.id}>
            <button
              type="button"
              className={styles.choice}
              aria-pressed={technique.id === openId}
              onClick={() => choose(technique.id)}
            >
              {technique.title}
            </button>
          </li>
        ))}
      </ul>

      {open && (
        <article className={styles.technique} aria-label={open.title}>
          <h3 className={styles.statsTitle}>{open.title}</h3>
          {open.description.split(/\n\s*\n/).map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          {open.exercises.map((exercise, index) => {
            const key = `${open.id}-${index}`;
            const bpm = tempos[key] ?? exercise.startBpm;
            const sounds = playing?.exercise === index;
            return (
              <div key={exercise.title}>
                <Tablature
                  instrument={instrument}
                  sequence={exercise.steps}
                  playingStep={sounds ? playing.step : undefined}
                  createRenderer={createScore}
                  theme={theme}
                  title={exercise.title}
                />
                <p className={styles.intro}>
                  {t('techniques.tempo', { start: exercise.startBpm, target: exercise.targetBpm })}
                </p>
                <div className={styles.playRow}>
                  <button
                    type="button"
                    className={styles.playButton}
                    aria-label={t(sounds ? 'techniques.stop' : 'techniques.play', {
                      exercise: exercise.title,
                    })}
                    onClick={() => (sounds ? audio.stop() : void play(index, bpm))}
                  >
                    {t(sounds ? 'sequence.stop' : 'techniques.playShort')}
                  </button>
                  <label className={styles.tempo}>
                    <span>{t('techniques.bpm', { bpm })}</span>
                    <input
                      type="range"
                      min={exercise.startBpm}
                      max={exercise.targetBpm}
                      step={1}
                      value={bpm}
                      disabled={sounds}
                      aria-label={t('techniques.bpmLabel', { exercise: exercise.title })}
                      onChange={(event) =>
                        setTempos({ ...tempos, [key]: Number(event.target.value) })
                      }
                    />
                  </label>
                </div>
              </div>
            );
          })}
        </article>
      )}
    </section>
  );
}
