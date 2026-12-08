import { useId, useState } from 'react';
import { DEFAULT_VOLUME, type AudioEngine } from '../../audio/index.ts';
import type { Pitch } from '../../core/pitch/index.ts';
import { t } from '../strings.ts';
import styles from './sound-bar.module.css';

const SECONDS_PER_NOTE = 0.4;
const PERCENT = 100;

interface SoundBarProps {
  readonly audio: AudioEngine;
  /** In the order they are played. Undefined with no scale chosen. */
  readonly scalePitches: readonly Pitch[] | undefined;
}

/** Under the neck: hear the scale, and the volume of everything. */
export function SoundBar({ audio, scalePitches }: SoundBarProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(DEFAULT_VOLUME);
  const id = useId();

  async function playScale(pitches: readonly Pitch[]) {
    setIsPlaying(true);
    try {
      await audio.playSequence(pitches, SECONDS_PER_NOTE);
    } finally {
      setIsPlaying(false);
    }
  }

  function changeVolume(value: number) {
    setVolume(value);
    audio.setVolume(value);
  }

  return (
    <div className={styles.bar}>
      <button
        type="button"
        className={styles.play}
        disabled={scalePitches === undefined}
        onClick={() => {
          if (isPlaying) audio.stop();
          else if (scalePitches) void playScale(scalePitches);
        }}
      >
        {t(isPlaying ? 'sound.stop' : 'sound.playScale')}
      </button>
      <div className={styles.volume}>
        <label htmlFor={`${id}-volume`}>{t('sound.volume')}</label>
        <input
          id={`${id}-volume`}
          type="range"
          min={0}
          max={PERCENT}
          step={5}
          value={Math.round(volume * PERCENT)}
          onChange={(event) => changeVolume(event.target.valueAsNumber / PERCENT)}
        />
      </div>
    </div>
  );
}
