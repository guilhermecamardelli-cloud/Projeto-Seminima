import { useEffect, useState } from 'react';
import type { AudioEngine } from '../../audio/index.ts';
import type { InstrumentDefinition } from '../../core/instrument/index.ts';
import { formatNote, type NotationStyle } from '../../core/notation/index.ts';
import { BEATS_PER_MEASURE } from '../../core/rhythm/index.ts';
import { createScale, findInScale } from '../../core/scale/index.ts';
import { metronomeDrill, type MetronomeDrillParams } from '../../exercises/index.ts';
import { Fretboard } from '../fretboard/fretboard.tsx';
import { t } from '../strings.ts';
import styles from './practice.module.css';

/** The best tempo of each drill, and how to tell of a new one. */
export interface DrillRecords {
  readonly bestBpm: Readonly<Record<string, number>>;
  readonly onGoodRound: (drill: string, bpm: number) => void;
}

interface DrillPlayerProps extends DrillRecords {
  readonly title: string;
  readonly params: MetronomeDrillParams;
  readonly instrument: InstrumentDefinition;
  readonly notation: NotationStyle;
  readonly audio: AudioEngine;
  /** Told how each round went. */
  readonly onAnswer: (correct: boolean) => void;
  readonly onBack: () => void;
  readonly backText: string;
}

/** Before a round, in it, after it, and after the last one. */
type Phase = 'ready' | 'playing' | 'asking' | 'over';

interface Beat {
  readonly measure: number;
  readonly beat: number;
}

/**
 * A scale with the metronome, faster after each good round (US-603). The app does not hear
 * the instrument: the user says how it went.
 */
export function DrillPlayer(props: DrillPlayerProps) {
  const { title, params, instrument, notation, audio, onAnswer, onBack, backText } = props;
  const { bestBpm, onGoodRound } = props;
  const [round, setRound] = useState(() => metronomeDrill.firstRound(params));
  const [phase, setPhase] = useState<Phase>('ready');
  const [beat, setBeat] = useState<Beat>();
  /** The fastest good round since the drill opened or started again. */
  const [reached, setReached] = useState<number>();

  useEffect(() => () => audio.stop(), [audio]);

  const scale = createScale(params.root, params.scale);
  const [from, to] = params.frets ?? [0, instrument.frets];
  const key = metronomeDrill.recordKey(params);
  const best = bestBpm[key];
  const isCounting = beat === undefined || beat.measure <= round.countInMeasures;

  async function play() {
    setBeat(undefined);
    setPhase('playing');
    const finished = await audio.playMeasures(
      { bpm: round.bpm, timeSignature: round.timeSignature, subdivision: 1 },
      round.countInMeasures + round.measures,
      (measure, current) => setBeat({ measure, beat: current }),
    );
    // A round cut short does not count.
    setPhase(finished ? 'asking' : 'ready');
  }

  function answer(managed: boolean) {
    onAnswer(managed);
    if (managed) {
      onGoodRound(key, round.bpm);
      setReached(round.bpm);
    }
    const next = metronomeDrill.nextRound(params, round, managed);
    if (next) setRound(next);
    setPhase(next ? 'ready' : 'over');
  }

  function restart() {
    setRound(metronomeDrill.firstRound(params));
    setReached(undefined);
    setPhase('ready');
  }

  function say(): string {
    switch (phase) {
      case 'ready':
        return t('drill.ready', { beats: BEATS_PER_MEASURE[round.timeSignature] });
      case 'playing':
        return t(isCounting ? 'drill.counting' : 'drill.play');
      case 'asking':
        return t('drill.ask');
      case 'over':
        return reached === undefined ? t('drill.overNone') : t('drill.over', { bpm: reached });
    }
  }

  return (
    <section aria-labelledby="exercise-title">
      <div className={styles.top}>
        <h2 id="exercise-title" className={styles.heading}>
          {title}
        </h2>
        <p className={styles.score}>
          {best === undefined ? t('drill.noBest') : t('drill.best', { bpm: best })}
        </p>
      </div>
      <p className={styles.instrument}>
        {t('practice.instrument', { instrument: instrument.name })}
      </p>
      <p className={styles.prompt}>
        {t('drill.prompt', {
          root: formatNote(params.root, notation),
          scale: t(`scale.${params.scale}`).toLowerCase(),
          value: t(`noteValue.${params.value}`),
          bpm: round.bpm,
        })}
      </p>

      <div className={styles.drill}>
        <p className={styles.say} aria-live="polite">
          {say()}
        </p>
        {phase === 'playing' && (
          <p className={styles.beat} data-counting={isCounting} aria-hidden="true">
            {beat?.beat}
          </p>
        )}
      </div>

      <div className={styles.actions}>
        {phase === 'ready' && (
          <button type="button" className={styles.next} onClick={() => void play()}>
            {t('drill.start')}
          </button>
        )}
        {phase === 'playing' && (
          <button type="button" className={styles.next} onClick={() => audio.stop()}>
            {t('drill.stop')}
          </button>
        )}
        {phase === 'asking' && (
          <>
            <button type="button" className={styles.next} onClick={() => answer(true)}>
              {t('drill.managed')}
            </button>
            <button type="button" className={styles.next} onClick={() => answer(false)}>
              {t('drill.notManaged')}
            </button>
          </>
        )}
        {phase === 'over' && (
          <button type="button" className={styles.next} onClick={restart}>
            {t('drill.restart')}
          </button>
        )}
      </div>

      <Fretboard
        instrument={instrument}
        markFor={(sound, { fret }) => {
          if (fret < from || fret > to) return undefined;
          const found = findInScale(scale, sound);
          return (
            found && {
              label: formatNote(found.note, notation),
              role: found.interval.number === 1 ? 'root' : 'scale',
            }
          );
        }}
        centerFret={params.frets && (from + to) / 2}
        onPlay={(pitch) => audio.playTogether([pitch])}
      />

      <div className={`${styles.actions} ${styles.below}`}>
        <button type="button" className={styles.back} onClick={onBack}>
          {backText}
        </button>
      </div>
    </section>
  );
}
