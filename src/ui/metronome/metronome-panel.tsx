import { useEffect, useId, useState } from 'react';
import type { AudioEngine } from '../../audio/index.ts';
import {
  MAX_BPM,
  MIN_BPM,
  SUBDIVISIONS,
  tempoMarking,
  TIME_SIGNATURES,
  type Subdivision,
  type TimeSignature,
} from '../../core/rhythm/index.ts';
import { Segments } from '../fretboard/segments.tsx';
import { t } from '../strings.ts';
import type { Theme } from '../theme/theme.ts';
import styles from './metronome-panel.module.css';
import { Pendulum } from './pendulum.tsx';

const DEFAULT_BPM = 80;

interface MetronomePanelProps {
  readonly audio: AudioEngine;
  /** Madeira shows a pendulum too (US-308). */
  readonly theme: Theme;
}

/** Tempo, time signature and clicks per beat; changes reach the metronome while it plays. */
export function MetronomePanel({ audio, theme }: MetronomePanelProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [bpm, setBpm] = useState(DEFAULT_BPM);
  const [timeSignature, setTimeSignature] = useState<TimeSignature>('4/4');
  const [subdivision, setSubdivision] = useState<Subdivision>(1);
  const id = useId();

  useEffect(() => {
    // An exercise may take its place: then this one is not playing any more.
    if (isPlaying) {
      audio.startMetronome({ bpm, timeSignature, subdivision }, () => setIsPlaying(false));
    }
  }, [audio, isPlaying, bpm, timeSignature, subdivision]);

  useEffect(() => () => audio.stopMetronome(), [audio]);

  function toggle() {
    if (isPlaying) audio.stopMetronome();
    setIsPlaying(!isPlaying);
  }

  // The Compasso panel stays as it was; Madeira names the tempo, as the scale of the pendulum.
  const isWood = theme === 'wood';
  const marking = t(`tempo.${tempoMarking(bpm)}`);
  const changeBpm = (value: number) => setBpm(Math.min(MAX_BPM, Math.max(MIN_BPM, value)));

  return (
    <section className={styles.panel} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className={styles.title}>
        {t('metronome.title')}
      </h2>

      {isWood && (
        <div className={styles.pendulum}>
          <Pendulum audio={audio} bpm={bpm} isPlaying={isPlaying} />
        </div>
      )}

      <div className={styles.tempo}>
        <label htmlFor={`${id}-bpm`} className={styles.label}>
          {t('metronome.bpm')}
        </label>
        <div className={styles.reading}>
          <button
            type="button"
            className={styles.step}
            aria-label={t('metronome.slower')}
            disabled={bpm <= MIN_BPM}
            onClick={() => changeBpm(bpm - 1)}
          >
            −
          </button>
          <output htmlFor={`${id}-bpm`} className={styles.bpm} aria-live="off">
            {bpm} <span>{t('metronome.bpmUnit')}</span>
          </output>
          <button
            type="button"
            className={styles.step}
            aria-label={t('metronome.faster')}
            disabled={bpm >= MAX_BPM}
            onClick={() => changeBpm(bpm + 1)}
          >
            +
          </button>
        </div>
        <input
          id={`${id}-bpm`}
          className={styles.slider}
          type="range"
          min={MIN_BPM}
          max={MAX_BPM}
          step={1}
          value={bpm}
          aria-valuetext={`${bpm} ${t('metronome.bpmUnit')}${isWood ? `, ${marking}` : ''}`}
          onChange={(event) => changeBpm(event.target.valueAsNumber)}
        />
        {isWood && <p className={styles.marking}>{marking}</p>}
      </div>

      <Segments
        className={styles.choice}
        legend={t('metronome.timeSignature')}
        options={TIME_SIGNATURES}
        textOf={(option) => option}
        value={timeSignature}
        onChange={setTimeSignature}
      />
      <Segments
        className={styles.choice}
        legend={t('metronome.subdivision')}
        options={SUBDIVISIONS.map(String) as readonly `${Subdivision}`[]}
        textOf={(option) => t(`metronome.subdivision.${option}`)}
        value={`${subdivision}`}
        onChange={(option) => setSubdivision(Number(option) as Subdivision)}
      />

      <button type="button" className={styles.play} aria-pressed={isPlaying} onClick={toggle}>
        {t(isPlaying ? 'metronome.stop' : 'metronome.start')}
      </button>
    </section>
  );
}
