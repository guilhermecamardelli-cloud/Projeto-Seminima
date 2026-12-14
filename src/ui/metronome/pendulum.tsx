import { useEffect, useRef } from 'react';
import type { AudioEngine } from '../../audio/index.ts';
import { MAX_BPM, MIN_BPM, TEMPO_MARKINGS } from '../../core/rhythm/index.ts';
import { t } from '../strings.ts';
import styles from './pendulum.module.css';

/** How far the arm swings to each side, in degrees: it stays over the body, clear of the names. */
const SWING_DEGREES = 12;
/** Part of a beat the lamp stays lit, from its click. */
const LAMP_BEATS = 0.15;
/** The middle of the drawing: the names of tempo go on both sides of the body. */
const CENTER = 150;
/** The arm turns around this point; the weight slides between these heights. */
const PIVOT = { x: CENTER, y: 238 };
const WEIGHT_TOP = 58;
const WEIGHT_BOTTOM = 196;
/** Half the width of the body and of its face at a height, both trapezoids. */
const bodyHalf = (y: number) => 30 + ((y - 14) / 250) * 46;
const faceHalf = (y: number) => 20 + ((y - 32) / 210) * 34;

interface PendulumProps {
  readonly audio: AudioEngine;
  readonly bpm: number;
  readonly isPlaying: boolean;
}

/**
 * How high the weight is: at the top for the slowest tempo, as on a real one. The scale is
 * logarithmic, so that the slow names, close in BPM, do not fall on top of each other.
 */
export function weightY(bpm: number): number {
  const share = Math.log(bpm / MIN_BPM) / Math.log(MAX_BPM / MIN_BPM);
  return WEIGHT_TOP + share * (WEIGHT_BOTTOM - WEIGHT_TOP);
}

/**
 * The arm is at one end at each click: the angle follows the beat that the sound engine
 * gives, so that it keeps the time of the clicks (US-308).
 */
export function swingDegrees(beat: number): number {
  return SWING_DEGREES * Math.cos(Math.PI * beat);
}

/**
 * A classic metronome for the Madeira look, of our own design (ADR-0009). Decorative: the
 * controls of the panel do the work, and the name of the tempo is written beside them.
 * With reduced motion the arm stands still, and the lamp shows the beat.
 */
export function Pendulum({ audio, bpm, isPlaying }: PendulumProps) {
  const drawing = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = drawing.current;
    if (svg === null) return undefined;
    const show = (beat: number | undefined) => {
      svg.style.setProperty('--angle', `${beat === undefined ? 0 : swingDegrees(beat)}deg`);
      const lit = beat !== undefined && beat >= 0 && beat % 1 < LAMP_BEATS;
      svg.toggleAttribute('data-lit', lit);
    };
    if (!isPlaying) {
      show(undefined);
      return undefined;
    }
    let frame = 0;
    const draw = () => {
      show(audio.metronomeBeat());
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [audio, isPlaying]);

  return (
    <svg
      ref={drawing}
      className={styles.pendulum}
      viewBox="0 0 300 280"
      aria-hidden="true"
      data-testid="pendulum"
    >
      <path className={styles.body} d="M120 14h60l46 250q2 12-10 12H84q-12 0-10-12Z" />
      <path className={styles.face} d="M130 32h40l34 210H96Z" />
      {TEMPO_MARKINGS.map(({ id, from }, index) => {
        // Where the top of the weight is at that tempo, one name to each side in turn.
        const y = weightY(from);
        const side = index % 2 === 0 ? -1 : 1;
        const outside = CENTER + side * (bodyHalf(y) + 3);
        return (
          <g key={id} className={styles.mark}>
            <line x1={outside} x2={CENTER + side * (faceHalf(y) - 6)} y1={y} y2={y} />
            <text x={outside + side * 3} y={y + 3.5} textAnchor={side < 0 ? 'end' : 'start'}>
              {t(`tempo.${id}`)}
            </text>
          </g>
        );
      })}
      <g className={styles.arm} style={{ transformOrigin: `${PIVOT.x}px ${PIVOT.y}px` }}>
        <rect x={CENTER - 2} y="34" width="4" height={PIVOT.y - 34} rx="2" />
        <path
          className={styles.weight}
          data-testid="weight"
          transform={`translate(0 ${weightY(bpm)})`}
          d="M136 0h28l-4 18H140Z"
        />
      </g>
      <circle className={styles.pivot} cx={PIVOT.x} cy={PIVOT.y} r="6" />
      <circle className={styles.lamp} cx={CENTER} cy="260" r="6" />
    </svg>
  );
}
