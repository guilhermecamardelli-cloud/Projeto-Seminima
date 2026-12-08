import { useEffect, useRef, type CSSProperties } from 'react';
import {
  pitchAt,
  type FretPosition,
  type InstrumentDefinition,
} from '../../core/instrument/index.ts';
import { SEMITONES_PER_OCTAVE, type Note } from '../../core/pitch/index.ts';
import { t } from '../strings.ts';
import styles from './fretboard.module.css';

/** How a note appears on the neck. */
export interface NoteMark {
  /** Empty to show the position without giving the answer. */
  readonly label: string;
  /** "plain" is a note shown with no scale chosen. */
  readonly role: 'root' | 'scale' | 'plain';
}

interface FretboardProps {
  readonly instrument: InstrumentDefinition;
  /** Called for each position. Where it gives undefined, nothing is drawn. */
  readonly markFor: (note: Note, position: FretPosition) => NoteMark | undefined;
  /** Fret to bring to the middle when the neck does not fit on the screen. */
  readonly centerFret?: number | undefined;
}

/**
 * The neck as a table, strings by frets, so that screen readers can walk through it.
 * String 1 is on top, as in tablature. It scrolls sideways when it does not fit.
 */
export function Fretboard({ instrument, markFor, centerFret }: FretboardProps) {
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (centerFret !== undefined && scroller.current) scrollToFret(scroller.current, centerFret);
  }, [centerFret, instrument]);

  const frets = Array.from({ length: instrument.frets + 1 }, (_, fret) => fret);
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
        <tbody>
          {instrument.strings.map((string) => (
            <tr key={string.index} style={{ '--string': string.index } as CSSProperties}>
              <th scope="row">
                <span className="visually-hidden">{t('fretboard.string')}</span> {string.index}
              </th>
              {frets.map((fret) => {
                const position = { string: string.index, fret };
                const mark = markFor(pitchAt(instrument, position).note, position);
                return (
                  <td key={fret} className={cellClass(instrument, fret)}>
                    {hasInlayBelow(instrument, string.index, fret) && (
                      <span className={styles.inlay} aria-hidden="true" />
                    )}
                    {mark && <NoteLabel {...mark} />}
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
  return (
    <span className={`${styles.note} ${noteClass(label, role)}`}>
      <span className={sizeClass(label)}>{label}</span>
      {role !== 'plain' && (
        <>
          {' '}
          <span className="visually-hidden">
            ({role === 'root' ? t('root.label') : t('fretboard.inScale')})
          </span>
        </>
      )}
    </span>
  );
}

/** With no scale, labels with ♯ or ♭ look different, to tell them apart at a glance. */
function noteClass(label: string, role: NoteMark['role']): string | undefined {
  if (role !== 'plain') return styles[role];
  return /[♯♭]/.test(label) ? styles.altered : styles.natural;
}

/** One dot in the middle of the neck, or two at the octave, drawn between two strings. */
function hasInlayBelow(instrument: InstrumentDefinition, string: number, fret: number): boolean {
  if (!instrument.markers.includes(fret)) return false;
  const distance = Math.abs(string - Math.floor(instrument.strings.length / 2));
  return fret % SEMITONES_PER_OCTAVE === 0 ? distance === 1 : distance === 0;
}
