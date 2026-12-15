import { useEffect, useId, useRef, useState } from 'react';
import type { AudioEngine } from '../../audio/index.ts';
import type { InstrumentDefinition, InstrumentString } from '../../core/instrument/index.ts';
import { formatNote, type NotationStyle } from '../../core/notation/index.ts';
import {
  detectFrequency,
  nearestPitch,
  readString,
  steadyFrequency,
  type StringReading,
} from '../../core/tuning/index.ts';
import { MicrophoneError, type Microphone } from '../../platform/index.ts';
import { t } from '../strings.ts';
import styles from './tuner-panel.module.css';

/** How often the sound is read: about 12 times a second. */
const READ_EVERY_MS = 80;
/** A reading stays on screen this long after the string stops sounding, to be read (#119). */
const HOLD_MS = 4000;
/** How many of the latest frequencies the needle follows, by their median: about 0.4 s. */
const STEADY_FRAMES = 5;
const FRAME_SIZE = 4096;

interface TunerPanelProps {
  readonly microphone: Microphone;
  /** Plays the reference notes (US-406). */
  readonly audio: AudioEngine;
  readonly instrument: InstrumentDefinition;
  readonly notation: NotationStyle;
}

interface Heard {
  readonly pitch: ReturnType<typeof nearestPitch>['pitch'];
  readonly reading: StringReading;
}

/**
 * The tuner (US-405): the microphone is on only while the tuner is, and the sound only passes
 * through memory (ADR-0012). It shows the note heard, the nearest open string and how far.
 */
export function TunerPanel({ microphone, audio, instrument, notation }: TunerPanelProps) {
  const [isOn, setOn] = useState(false);
  const [isListening, setListening] = useState(false);
  const [problem, setProblem] = useState<MicrophoneError['reason']>();
  const [heard, setHeard] = useState<Heard>();
  /** The string whose reference note is sounding (US-406). */
  const [held, setHeld] = useState<number>();
  const heldRef = useRef(false);
  const id = useId();

  // The instrument can change while listening: the reading follows it without reopening.
  const instrumentRef = useRef(instrument);
  useEffect(() => {
    instrumentRef.current = instrument;
  }, [instrument]);
  /** Turns the microphone off; set while it is on or opening. */
  const stopRef = useRef<() => void>(undefined);

  // Leaving the tuner tab unmounts it: the microphone and a held note stop with it.
  useEffect(
    () => () => {
      stopRef.current?.();
      if (heldRef.current) audio.stop();
    },
    [audio],
  );

  function toggleReference(string: InstrumentString) {
    if (held === string.index) {
      audio.stop();
      heldRef.current = false;
      setHeld(undefined);
    } else {
      audio.holdNote(string.open);
      heldRef.current = true;
      setHeld(string.index);
    }
  }

  function turnOff() {
    stopRef.current?.();
    stopRef.current = undefined;
    setOn(false);
    setListening(false);
    setHeard(undefined);
  }

  /**
   * Opens the microphone in the tap itself: Safari only lets sound start inside a user gesture,
   * and a context started later stays paused, hearing only silence (#119).
   */
  function turnOn() {
    setProblem(undefined);
    setOn(true);
    let stopped = false;
    let stopListening = () => {};
    stopRef.current = () => {
      stopped = true;
      stopListening();
    };
    microphone.open().then(
      (input) => {
        if (stopped) {
          input.close();
          return;
        }
        setListening(true);
        const frame = new Float32Array(FRAME_SIZE);
        let lastHeard = 0;
        let recent: number[] = [];
        const timer = setInterval(() => {
          input.read(frame);
          const heardNow = detectFrequency(frame, input.sampleRate);
          const now = Date.now();
          if (heardNow !== undefined) recent = [...recent, heardNow].slice(-STEADY_FRAMES);
          else if (now - lastHeard > HOLD_MS) recent = [];
          const frequency = heardNow === undefined ? undefined : steadyFrequency(recent);
          const reading =
            frequency === undefined ? undefined : readString(instrumentRef.current, frequency);
          if (frequency !== undefined && reading !== undefined) {
            lastHeard = now;
            setHeard({ pitch: nearestPitch(frequency).pitch, reading });
          } else if (now - lastHeard > HOLD_MS) {
            setHeard(undefined);
          }
        }, READ_EVERY_MS);
        stopListening = () => {
          clearInterval(timer);
          input.close();
        };
      },
      (error: unknown) => {
        if (stopped) return;
        stopRef.current = undefined;
        setOn(false);
        setProblem(error instanceof MicrophoneError ? error.reason : 'unavailable');
      },
    );
  }

  function toggle() {
    if (isOn) turnOff();
    else turnOn();
  }

  const cents = heard ? Math.round(heard.reading.cents) : 0;
  const needle = Math.min(50, Math.max(-50, cents));

  // From the thickest string, as they lie under the hand.
  const strings = [...instrument.strings].sort((a, b) => b.index - a.index);

  return (
    <section className={styles.panel} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className={styles.title}>
        {t('tuner.title')}
      </h2>

      <div className={styles.reading} aria-live="polite">
        {heard ? (
          <>
            <p className={styles.note}>{formatNote(heard.pitch.note, notation)}</p>
            <p className={styles.string}>
              {t('tuner.string', {
                number: heard.reading.string.index,
                note: formatNote(heard.reading.string.open.note, notation),
              })}
            </p>
            <div
              className={styles.meter}
              role="img"
              aria-label={t('tuner.cents', { cents: cents > 0 ? `+${cents}` : `${cents}` })}
            >
              <span className={styles.center} />
              <span
                className={styles.needle}
                data-state={heard.reading.state}
                style={{ left: `${50 + needle}%` }}
              />
            </div>
            <p className={styles.state} data-state={heard.reading.state}>
              {t(`tuner.${heard.reading.state}`)}
            </p>
          </>
        ) : (
          <p className={styles.waiting}>
            {t(!isOn ? 'tuner.idle' : isListening ? 'tuner.listening' : 'tuner.opening')}
          </p>
        )}
      </div>

      <button type="button" className={styles.play} aria-pressed={isOn} onClick={toggle}>
        {t(isOn ? 'tuner.stop' : 'tuner.start')}
      </button>
      {problem && (
        <p className={styles.notice} role="alert">
          {t(`tuner.${problem}`)}
        </p>
      )}
      <p className={styles.hint}>{t('tuner.privacy')}</p>

      <h3 className={styles.subtitle}>{t('tuner.reference.title')}</h3>
      <p className={styles.hint}>{t('tuner.reference.intro')}</p>
      <div className={styles.references}>
        {strings.map((string) => {
          const note = formatNote(string.open.note, notation);
          return (
            <button
              key={string.index}
              type="button"
              className={styles.reference}
              aria-pressed={held === string.index}
              aria-label={t('tuner.reference.play', { number: string.index, note })}
              onClick={() => toggleReference(string)}
            >
              <span className={styles.referenceNumber}>{string.index}</span>
              {note}
            </button>
          );
        })}
      </div>
    </section>
  );
}
