import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import {
  pitchAt,
  type FretPosition,
  type InstrumentDefinition,
} from '../../core/instrument/index.ts';
import { SEMITONES_PER_OCTAVE, type Note, type Pitch } from '../../core/pitch/index.ts';
import { t } from '../strings.ts';
import styles from './fretboard.module.css';

/** How a note appears on the neck. */
export interface NoteMark {
  /** Empty to show the position without giving the answer. */
  readonly label: string;
  /**
   * "plain" is a note shown with no scale or chord chosen. "marked" and "unmarked" are for a
   * neck where the user marks notes: each place is then a button that stays pressed.
   */
  readonly role: 'root' | 'scale' | 'chord' | 'plain' | 'marked' | 'unmarked';
}

interface FretboardProps {
  readonly instrument: InstrumentDefinition;
  /** Called for each position. Where it gives undefined, nothing is drawn. */
  readonly markFor: (note: Note, position: FretPosition) => NoteMark | undefined;
  /** Fret to bring to the middle when the neck does not fit on the screen. */
  readonly centerFret?: number | undefined;
  /** Called with what sounds at the position the user presses, and where. */
  readonly onPlay: (pitch: Pitch, position: FretPosition) => void;
  /** Strings not played in a chord: marked with an × at the nut. */
  readonly mutedStrings?: readonly number[] | undefined;
}

/**
 * The neck as a table, strings by frets, so that screen readers can walk through it.
 * String 1 is on top, as in tablature. It scrolls sideways when it does not fit.
 * Each note is a button. Tab stops at one of them only; the arrow keys go to the others.
 */
export function Fretboard(props: FretboardProps) {
  const { instrument, markFor, centerFret, onPlay, mutedStrings = [] } = props;
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (centerFret !== undefined && scroller.current) scrollToFret(scroller.current, centerFret);
  }, [centerFret, instrument]);

  const frets = Array.from({ length: instrument.frets + 1 }, (_, fret) => fret);
  const cells = instrument.strings.flatMap(({ index }) =>
    frets.map((fret) => {
      const position = { string: index, fret };
      const pitch = pitchAt(instrument, position);
      return { position, pitch, mark: markFor(pitch.note, position) };
    }),
  );
  const [lastFocused, setLastFocused] = useState<FretPosition>();
  const marked = cells.filter(({ mark }) => mark !== undefined);
  const tabStop = marked.find(({ position }) => isSamePosition(position, lastFocused)) ?? marked[0];
  const caption = `${t('fretboard.caption')} ${instrument.name}`;

  return (
    // Focusable so that the keyboard can scroll it.
    <div ref={scroller} className={styles.scroller} role="region" aria-label={caption} tabIndex={0}>
      <table className={styles.fretboard}>
        <caption className="visually-hidden">{caption}</caption>
        <thead>
          <tr>
            <td className={styles.corner} />
            {frets.map((fret) => {
              const isMarker = instrument.markers.includes(fret);
              return (
                <th
                  key={fret}
                  scope="col"
                  className={isMarker ? styles.markerFret : undefined}
                  style={{ '--fret': fret } as CSSProperties}
                >
                  <span className="visually-hidden">{t('fretboard.fret')}</span> {fret}
                  {isMarker && (
                    <>
                      {' '}
                      <span className="visually-hidden">{t('fretboard.marker')}</span>
                    </>
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody onKeyDown={moveWithArrows}>
          {instrument.strings.map((string) => (
            <tr key={string.index} style={{ '--string': string.index } as CSSProperties}>
              <th scope="row">
                <span className="visually-hidden">{t('fretboard.string')}</span> {string.index}
              </th>
              {cells
                .filter(({ position }) => position.string === string.index)
                .map((cell) => {
                  const { position, pitch, mark } = cell;
                  const { fret } = position;
                  return (
                    <td key={fret} className={cellClass(instrument, fret)}>
                      {hasInlayBelow(instrument, string.index, fret) && (
                        <span className={styles.inlay} aria-hidden="true" />
                      )}
                      {fret === 0 && mutedStrings.includes(string.index) && (
                        <span className={styles.muted}>
                          <span aria-hidden="true">×</span>
                          <span className="visually-hidden">{t('fretboard.muted')}</span>
                        </span>
                      )}
                      {mark && (
                        <button
                          type="button"
                          className={styles.play}
                          tabIndex={cell === tabStop ? 0 : -1}
                          data-string={position.string}
                          data-fret={fret}
                          aria-pressed={isPressed(mark)}
                          onFocus={() => setLastFocused(position)}
                          onClick={() => onPlay(pitch, position)}
                        >
                          <NoteLabel {...mark} />
                        </button>
                      )}
                    </td>
                  );
                })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Undefined where a press only plays the note. */
function isPressed({ role }: NoteMark): boolean | undefined {
  if (role === 'marked') return true;
  return role === 'unmarked' ? false : undefined;
}

function isSamePosition(a: FretPosition, b: FretPosition | undefined): boolean {
  return a.string === b?.string && a.fret === b.fret;
}

const ARROWS: Readonly<Record<string, { string: number; fret: number }>> = {
  ArrowLeft: { string: 0, fret: -1 },
  ArrowRight: { string: 0, fret: 1 },
  ArrowUp: { string: -1, fret: 0 },
  ArrowDown: { string: 1, fret: 0 },
};

/** Goes to the next note on the same string, or to the nearest one on the next string. */
function moveWithArrows(event: KeyboardEvent<HTMLElement>): void {
  const step = ARROWS[event.key];
  if (step === undefined) return;
  event.preventDefault(); // the neck would scroll too
  const from = positionOf(event.target as HTMLElement);
  const [next] = [...event.currentTarget.querySelectorAll('button')]
    .map((button) => ({ button, ...positionOf(button) }))
    .filter(({ string, fret }) =>
      step.string === 0
        ? string === from.string && (fret - from.fret) * step.fret > 0
        : string === from.string + step.string,
    )
    .sort((a, b) => Math.abs(a.fret - from.fret) - Math.abs(b.fret - from.fret));
  next?.button.focus();
}

function positionOf(button: HTMLElement): FretPosition {
  return { string: Number(button.dataset['string']), fret: Number(button.dataset['fret']) };
}

/** Accepts a point between two frets, such as 6.5. */
function scrollToFret(scroller: HTMLElement, fret: number): void {
  const headers = scroller.querySelectorAll<HTMLElement>('thead th');
  const before = headers[Math.floor(fret)];
  const after = headers[Math.ceil(fret)];
  if (!before || !after) return;
  const center = (before.offsetLeft + after.offsetLeft + after.offsetWidth) / 2;
  scroller.scrollLeft = center - scroller.clientWidth / 2;
}

function cellClass(instrument: InstrumentDefinition, fret: number): string | undefined {
  if (fret === 0) return styles.open;
  return instrument.markers.includes(fret) ? styles.markerCell : undefined;
}

/** Solfège names are wider than letters: "Mi♯", "Sol♯" and "Sol♯♯" need more and more room. */
function sizeClass(label: string): string | undefined {
  if (label.length < 3) return undefined;
  if (label.length === 3) return styles.medium;
  return label.length === 4 ? styles.long : styles.longest;
}

function NoteLabel({ label, role }: NoteMark) {
  const hint = HINTS[role]?.();
  return (
    <span className={`${styles.note} ${noteClass(label, role)}`}>
      <span className={sizeClass(label)}>{label}</span>
      {hint && (
        <>
          {' '}
          <span className="visually-hidden">({hint})</span>
        </>
      )}
    </span>
  );
}

/** A mark needs no words: the button says that it is pressed. */
const HINTS: Readonly<Partial<Record<NoteMark['role'], () => string>>> = {
  root: () => t('root.label'),
  scale: () => t('fretboard.inScale'),
  chord: () => t('fretboard.inChord'),
};

/** With no scale, labels with ♯ or ♭ look different, to tell them apart at a glance. */
function noteClass(label: string, role: NoteMark['role']): string | undefined {
  // A note of the chord looks like a note of the scale: both draw a shape on the neck.
  if (role === 'chord') return styles.scale;
  if (role !== 'plain') return styles[role];
  // A place to touch with no name yet, as in an exercise.
  if (label === '') return styles.empty;
  return /[♯♭]/.test(label) ? styles.altered : styles.natural;
}

/** One dot in the middle of the neck, or two at the octave, drawn between two strings. */
function hasInlayBelow(instrument: InstrumentDefinition, string: number, fret: number): boolean {
  if (!instrument.markers.includes(fret)) return false;
  const distance = Math.abs(string - Math.floor(instrument.strings.length / 2));
  return fret % SEMITONES_PER_OCTAVE === 0 ? distance === 1 : distance === 0;
}
