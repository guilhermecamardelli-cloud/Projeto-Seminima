import { useEffect, useId, useRef, useState } from 'react';
import type { AudioEngine } from '../../audio/index.ts';
import { backingPitches, progressionChords } from '../../core/harmony/index.ts';
import { formatChord, formatNote, type NotationStyle } from '../../core/notation/index.ts';
import { noteToString, parseNote, ROOT_NOTES } from '../../core/pitch/index.ts';
import type { TimedStep } from '../../core/sequence/index.ts';
import type { Progression } from '../../lessons/progressions.ts';
import { t } from '../strings.ts';
import styles from './practice.module.css';

const BEATS_PER_CHORD = 4;
const DEFAULT_BPM = 90;
const MIN_BPM = 50;
const MAX_BPM = 160;

interface BackingTrackProps {
  readonly progressions: readonly Progression[];
  readonly audio: AudioEngine;
  readonly notation: NotationStyle;
}

/**
 * A backing track to play along with (US-404): a progression of content/progressions in a key,
 * one chord a measure, struck on each beat with its root in the bass on the first, again and
 * again until stopped. The chord that sounds is marked.
 */
export function BackingTrack({ progressions, audio, notation }: BackingTrackProps) {
  const [tonic, setTonic] = useState('C');
  const [progressionId, setProgressionId] = useState(progressions[0]?.id);
  const [bpm, setBpm] = useState(DEFAULT_BPM);
  const [playing, setPlaying] = useState<number | undefined>(undefined);
  const id = useId();
  const playingRef = useRef(false);
  useEffect(() => {
    playingRef.current = playing !== undefined;
  }, [playing]);
  // Leaving the Practice tab stops the backing.
  useEffect(
    () => () => {
      if (playingRef.current) audio.stop();
    },
    [audio],
  );

  const progression = progressions.find(({ id: candidate }) => candidate === progressionId);
  if (progression === undefined) return null;
  const chords = progressionChords(
    parseNote(tonic),
    progression.quality,
    progression.chords,
    progression.sevenths,
  );

  /** A change of key, progression or tempo stops what plays: the next play uses it. */
  function change(apply: () => void) {
    if (playing !== undefined) audio.stop();
    apply();
  }

  async function play() {
    const seconds = 60 / bpm;
    const steps: TimedStep[] = chords.flatMap((chord) => {
      const { bass, chord: above } = backingPitches(chord);
      return Array.from({ length: BEATS_PER_CHORD }, (_, beat) => ({
        pitches: beat === 0 ? [bass, ...above] : above,
        seconds,
      }));
    });
    setPlaying(0);
    try {
      await audio.playSteps(steps, {
        loop: true,
        onStep: (index) => setPlaying(Math.floor(index / BEATS_PER_CHORD)),
      });
    } finally {
      setPlaying(undefined);
    }
  }

  const isPlaying = playing !== undefined;
  const keyName = (text: string) =>
    formatNote(parseNote(text), notation) + (progression.quality === 'minor' ? 'm' : '');

  return (
    <section className={styles.stats} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className={styles.heading}>
        {t('backing.title')}
      </h2>
      <p className={styles.intro}>{t('backing.intro')}</p>
      <div className={styles.backingFields}>
        <div className={styles.field}>
          <label htmlFor={`${id}-progression`}>{t('backing.progression')}</label>
          <select
            id={`${id}-progression`}
            value={progression.id}
            onChange={(event) => change(() => setProgressionId(event.target.value))}
          >
            {progressions.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title}
              </option>
            ))}
          </select>
        </div>
        <div className={styles.field}>
          <label htmlFor={`${id}-key`}>{t('backing.key')}</label>
          <select
            id={`${id}-key`}
            value={tonic}
            onChange={(event) => change(() => setTonic(event.target.value))}
          >
            {ROOT_NOTES.map((note) => (
              <option key={noteToString(note)} value={noteToString(note)}>
                {keyName(noteToString(note))}
              </option>
            ))}
          </select>
        </div>
      </div>
      <ol className={styles.chords} aria-label={t('backing.chords')}>
        {chords.map((chord, index) => (
          <li key={index} aria-current={playing === index ? 'step' : undefined}>
            {formatChord(chord, notation)}
          </li>
        ))}
      </ol>
      <div className={styles.playRow}>
        <button
          type="button"
          className={styles.playButton}
          onClick={() => (isPlaying ? audio.stop() : void play())}
        >
          {t(isPlaying ? 'sequence.stop' : 'backing.play')}
        </button>
        <label className={styles.tempo}>
          <span>{t('techniques.bpm', { bpm })}</span>
          <input
            type="range"
            min={MIN_BPM}
            max={MAX_BPM}
            step={1}
            value={bpm}
            aria-label={t('backing.bpm')}
            onChange={(event) => change(() => setBpm(Number(event.target.value)))}
          />
        </label>
      </div>
    </section>
  );
}
