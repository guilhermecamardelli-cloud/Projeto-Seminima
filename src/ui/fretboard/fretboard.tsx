import type { CSSProperties } from 'react';
import { pitchAt, type InstrumentDefinition } from '../../core/instrument/index.ts';
import { SEMITONES_PER_OCTAVE, type Note } from '../../core/pitch/index.ts';
import { t } from '../strings.ts';
import styles from './fretboard.module.css';

interface FretboardProps {
  readonly instrument: InstrumentDefinition;
  /** What to write on each note. Without it the neck is shown empty. */
  readonly labelFor?: ((note: Note) => string) | undefined;
}

/**
 * The neck as a table, strings by frets, so that screen readers can walk through it.
 * String 1 is on top, as in tablature. It scrolls sideways when it does not fit.
 */
export function Fretboard({ instrument, labelFor }: FretboardProps) {
  const frets = Array.from({ length: instrument.frets + 1 }, (_, fret) => fret);
  const caption = `${t('fretboard.caption')} ${instrument.name}`;

  return (
    // Focusable so that the keyboard can scroll it.
    <div className={styles.scroller} role="region" aria-label={caption} tabIndex={0}>
      <table className={styles.fretboard}>
        <caption className="visually-hidden">{caption}</caption>
        <thead>
          <tr>
            <td className={styles.corner} />
            {frets.map((fret) => {
              const isMarker = instrument.markers.includes(fret);
              return (
                <th key={fret} scope="col" className={isMarker ? styles.markerFret : undefined}>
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
                const { note } = pitchAt(instrument, { string: string.index, fret });
                return (
                  <td key={fret} className={fret === 0 ? styles.open : undefined}>
                    {hasInlayBelow(instrument, string.index, fret) && (
                      <span className={styles.inlay} aria-hidden="true" />
                    )}
                    {labelFor && <NoteLabel text={labelFor(note)} />}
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

/** Labels with ♯ or ♭ are outlined and the others filled, to tell them apart at a glance. */
function NoteLabel({ text }: { readonly text: string }) {
  return <span className={/[♯♭]/.test(text) ? styles.altered : styles.natural}>{text}</span>;
}

/** One dot in the middle of the neck, or two at the octave, drawn between two strings. */
function hasInlayBelow(instrument: InstrumentDefinition, string: number, fret: number): boolean {
  if (!instrument.markers.includes(fret)) return false;
  const distance = Math.abs(string - Math.floor(instrument.strings.length / 2));
  return fret % SEMITONES_PER_OCTAVE === 0 ? distance === 1 : distance === 0;
}
