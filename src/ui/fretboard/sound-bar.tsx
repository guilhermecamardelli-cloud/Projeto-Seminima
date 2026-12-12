import { useId, useState, type ReactNode } from 'react';
import type { AudioEngine } from '../../audio/index.ts';
import type { Pitch } from '../../core/pitch/index.ts';
import { t } from '../strings.ts';
import styles from './sound-bar.module.css';

const SECONDS_PER_NOTE = 0.4;
const PERCENT = 100;

/** A button that plays something. Note by note it can be stopped; together it just rings. */
export interface Sound {
  readonly text: string;
  readonly order: 'together' | 'one-by-one';
  /** Empty when there is nothing to hear. */
  readonly pitches: readonly Pitch[];
}

interface SoundBarProps {
  readonly audio: AudioEngine;
  /** From 0 to 1. The App keeps it, saves it and gives it to the audio. */
  readonly volume: number;
  readonly onVolumeChange: (volume: number) => void;
  /** One button for each. At most one of them plays note by note. */
  readonly sounds: readonly Sound[];
  /** Another button beside them. */
  readonly children?: ReactNode;
}

/** Under the neck: hear what it shows, and the volume of everything. */
export function SoundBar({ audio, volume, onVolumeChange, sounds, children }: SoundBarProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const id = useId();

  async function playOneByOne(pitches: readonly Pitch[]) {
    setIsPlaying(true);
    try {
      await audio.playSequence(pitches, SECONDS_PER_NOTE);
    } finally {
      setIsPlaying(false);
    }
  }

  return (
    <div className={`${styles.bar} ${sounds.length > 1 ? styles.several : ''}`}>
      {sounds.map(({ text, order, pitches }) => {
        const stops = order === 'one-by-one' && isPlaying;
        return (
          <button
            key={text}
            type="button"
            className={styles.play}
            disabled={pitches.length === 0}
            onClick={() => {
              if (stops) audio.stop();
              else if (order === 'one-by-one') void playOneByOne(pitches);
              else audio.playTogether(pitches);
            }}
          >
            {stops ? t('sound.stop') : text}
          </button>
        );
      })}
      {children}
      <div className={styles.volume}>
        <label htmlFor={`${id}-volume`}>{t('sound.volume')}</label>
        <input
          id={`${id}-volume`}
          type="range"
          min={0}
          max={PERCENT}
          step={5}
          value={Math.round(volume * PERCENT)}
          onChange={(event) => onVolumeChange(event.target.valueAsNumber / PERCENT)}
        />
      </div>
    </div>
  );
}
