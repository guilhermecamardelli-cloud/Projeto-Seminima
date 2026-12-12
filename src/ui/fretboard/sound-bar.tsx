import { useId, useState } from 'react';
import type { AudioEngine } from '../../audio/index.ts';
import type { Pitch } from '../../core/pitch/index.ts';
import { t } from '../strings.ts';
import styles from './sound-bar.module.css';

const SECONDS_PER_NOTE = 0.4;
const PERCENT = 100;

/** A scale is heard note by note, and can be stopped; a chord is heard all at once. */
export type Sound =
  | { readonly kind: 'scale'; readonly pitches: readonly Pitch[] }
  | { readonly kind: 'chord'; readonly pitches: readonly Pitch[] };

interface SoundBarProps {
  readonly audio: AudioEngine;
  /** From 0 to 1. The App keeps it, saves it and gives it to the audio. */
  readonly volume: number;
  readonly onVolumeChange: (volume: number) => void;
  /** What the button plays, or undefined when there is nothing to hear. */
  readonly sound: Sound | undefined;
  /** Says what the button plays when there is nothing to hear. */
  readonly kind: Sound['kind'];
}

/** Under the neck: hear the scale or the chord, and the volume of everything. */
export function SoundBar({ audio, volume, onVolumeChange, sound, kind }: SoundBarProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const id = useId();

  async function playScale(pitches: readonly Pitch[]) {
    setIsPlaying(true);
    try {
      await audio.playSequence(pitches, SECONDS_PER_NOTE);
    } finally {
      setIsPlaying(false);
    }
  }

  function play() {
    if (isPlaying) audio.stop();
    else if (sound?.kind === 'scale') void playScale(sound.pitches);
    else if (sound?.kind === 'chord') audio.playTogether(sound.pitches);
  }

  const text = isPlaying ? 'sound.stop' : kind === 'chord' ? 'sound.playChord' : 'sound.playScale';
  return (
    <div className={styles.bar}>
      <button type="button" className={styles.play} disabled={sound === undefined} onClick={play}>
        {t(text)}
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
          onChange={(event) => onVolumeChange(event.target.valueAsNumber / PERCENT)}
        />
      </div>
    </div>
  );
}
